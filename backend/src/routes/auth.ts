import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { User } from '../models/User';
import { Loan } from '../models/Loan';
import { acceptableEmail } from '../utils/signupEmail';
import { RefreshToken } from '../models/RefreshToken';
import { EmailVerificationToken, PasswordResetToken } from '../models/Token';
import {
  hashPassword,
  verifyPassword,
  signAccess,
  authMiddleware,
} from '../middleware/auth';
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
  sendSecurityNotification,
} from '../services/mailer';
import {
  generateOAuthState,
  verifyOAuthState,
  getGoogleAuthUrl,
  exchangeCodeForTokens,
  verifyGoogleIdToken,
  handleGoogleIdentity,
} from '../services/googleAuth';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { isIsoCurrency } from '../utils/currency';
import { requireUrl } from '../config/urls';
import { AuditLog } from '../models/AuditLog';
import { emailLimiter } from '../middleware/emailLimiter';
import { matchingStep } from '../services/totp';
import { signupSource } from '../services/metrics';

const router = Router();
// bcrypt hash of a random throwaway string (cost 12), only used to equalise login timing.
const DUMMY_HASH = '$2a$12$Ji3XLOg4Y2oe1axlOAoUS.ssgGQvfcJz8Weyv3KlO6FtFgzXA9/su';
const ACCESS_TOKEN_MS = 15 * 60 * 1000;
const REFRESH_TOKEN_MS = 30 * 24 * 60 * 60 * 1000;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
});

// The tight limit is per email and visitor; the higher one caps guessing or mail-bombing spread over many visitors.
const loginAccountLimiter = [
  emailLimiter(15 * 60 * 1000, 10, { skipSuccessfulRequests: true, perIp: true }),
  emailLimiter(15 * 60 * 1000, 50, { skipSuccessfulRequests: true }),
];
const emailSendLimiter = [
  emailLimiter(60 * 60 * 1000, 5, { skipFailedRequests: true, perIp: true }),
  emailLimiter(60 * 60 * 1000, 20, { skipFailedRequests: true }),
];
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

// Reject protocol-relative and backslash redirects (e.g. //evil.com, /\evil.com)
function safeRedirectPath(raw: unknown, fallback = '/loans'): string {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return fallback;
  try {
    const base = 'http://clearpath.invalid';
    const url = new URL(raw, base);
    const path = url.pathname + url.search + url.hash;
    return url.origin === base && !path.startsWith('//') ? path : fallback;
  } catch {
    return fallback;
  }
}

function asyncHandler(
  handler: (req: import('express').Request, res: import('express').Response) => Promise<unknown>,
) {
  return (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
    handler(req, res).catch(next);
  };
}

export function getCookieOptions(maxAge: number) {
  const isProd = process.env.NODE_ENV === 'production';
  const configuredSameSite = (process.env.COOKIE_SAMESITE || (isProd ? 'lax' : 'lax')).toLowerCase();
  const sameSite = (['none', 'lax', 'strict'].includes(configuredSameSite)
    ? configuredSameSite
    : 'lax') as 'none' | 'lax' | 'strict';
  const secure = isProd || sameSite === 'none' || process.env.COOKIE_SECURE === 'true';

  return {
    httpOnly: true,
    secure,
    sameSite,
    path: '/',
    domain: process.env.COOKIE_DOMAIN || undefined,
    maxAge,
  };
}

function tokenHash(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function newToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function issueSession(
  res: import('express').Response,
  user: { _id: unknown; sessionVersion: number },
  refreshToken: string,
) {
  res.cookie('access_token', signAccess(String(user._id), user.sessionVersion), getCookieOptions(ACCESS_TOKEN_MS));
  res.cookie('refresh_token', refreshToken, getCookieOptions(REFRESH_TOKEN_MS));
}

export function clearSession(res: import('express').Response) {
  const options = getCookieOptions(0);
  res.clearCookie('access_token', options);
  res.clearCookie('refresh_token', options);
}

const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());

const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(100).optional(),
});

// Addresses nobody confirmed are not kept: they may belong to someone else. Accounts holding a loan are left alone.
export async function removeUnverifiedAccounts() {
  const week = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const stale = await User.find({ emailVerified: false, role: 'USER', createdAt: { $lt: week } }).select('_id').limit(100);
  if (!stale.length) return;
  const ids = stale.map((u) => u._id);
  const keep = new Set((await Loan.distinct('userId', { userId: { $in: ids } })).map(String));
  const gone = ids.filter((id) => !keep.has(String(id)));
  await EmailVerificationToken.deleteMany({ userId: { $in: gone } });
  await User.deleteMany({ _id: { $in: gone }, emailVerified: false });
}

router.post('/auth/register', authLimiter, emailSendLimiter, asyncHandler(async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const { email, password, name } = parsed.data;
  // Tests use made-up domains, so the DNS check is off there; it has its own test.
  if (process.env.NODE_ENV !== 'test' && !(await acceptableEmail(email))) return res.status(422).json({ error: 'Use a real email address that can receive mail.' });
  await removeUnverifiedAccounts().catch((error) => console.error('Unverified account cleanup failed', error));
  const exists = await User.findOne({ email });
  if (exists) return res.status(409).json({ error: 'Email already registered' });
  const passwordHash = await hashPassword(password);
  const source = signupSource(req);
  const user = await User.create({ email, passwordHash, role: 'USER', authProvider: 'local', profile: { name }, ...(source ? { signupSource: source } : {}) });
  const token = newToken();
  await EmailVerificationToken.create({
    userId: user._id,
    tokenHash: tokenHash(token),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  try {
    await sendVerificationEmail(user.email, token);
  } catch (error) {
    console.error('Email verification delivery failed', error);
    await EmailVerificationToken.deleteOne({ userId: user._id });
    await User.deleteOne({ _id: user._id });
    return res.status(503).json({ error: 'Email verification is temporarily unavailable' });
  }
  return res.status(201).json({
    message: 'Check your email to verify your account before signing in.',
    user: { id: user._id, email: user.email, role: user.role },
  });
}));

// The link alone is not enough: the password proves the person who clicked is the person who registered. Otherwise a
// stranger could register someone else's address and keep the password after the real owner clicked the link.
router.post('/auth/verify-email', authLimiter, asyncHandler(async (req, res) => {
  const parsed = z.object({ token: z.string().min(1), password: z.string().min(1).max(128) }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Enter the password you chose when you signed up.' });
  const invalid = { error: 'Verification link is invalid or expired' };
  const live = { tokenHash: tokenHash(parsed.data.token), used: false, expiresAt: { $gt: new Date() } };
  const pending = await EmailVerificationToken.findOne(live);
  const account = pending ? await User.findById(pending.userId).select('passwordHash email role status totpEnabled sessionVersion') : null;
  if (!account?.passwordHash) return res.status(400).json(invalid);
  if (!(await verifyPassword(parsed.data.password, account.passwordHash))) {
    return res.status(400).json({ error: 'That password is not the one used to sign up. If you did not create this account, use "Forgot password" to take it over.' });
  }
  const verification = await EmailVerificationToken.findOneAndUpdate(live, { $set: { used: true } }, { new: false });
  if (!verification) return res.status(400).json(invalid);
  await User.updateOne({ _id: verification.userId }, { $set: { emailVerified: true } });
  // Same conditions as a password sign-in; anyone else is sent to the sign-in page.
  if (account.status !== 'active' || account.totpEnabled) return res.json({ message: 'Email verified. You can now sign in.' });
  const refresh = newToken();
  await RefreshToken.create({ userId: account._id, tokenHash: tokenHash(refresh), expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS) });
  issueSession(res, account, refresh);
  return res.json({ message: 'Email verified. You are signed in.', user: { id: account._id, email: account.email, role: account.role } });
}));

const loginSchema = z.object({ email: emailSchema, password: z.string().min(1), code: z.string().trim().max(40).optional() });

// Second step for accounts that turned it on. A code works once; the recovery code switches two-step sign-in off.
async function passesSecondStep(userId: string, code: string, ip?: string): Promise<boolean> {
  const secrets = await User.findById(userId).select('+totpSecret +totpLastStep +totpRecoveryHash');
  if (!secrets?.totpSecret) return false;
  const step = matchingStep(secrets.totpSecret, code, secrets.totpLastStep);
  if (step !== null) {
    const used = await User.updateOne({ _id: userId, $or: [{ totpLastStep: { $lt: step } }, { totpLastStep: null }] }, { $set: { totpLastStep: step } });
    return used.modifiedCount === 1;
  }
  if (!secrets.totpRecoveryHash || tokenHash(code.toLowerCase()) !== secrets.totpRecoveryHash) return false;
  await User.updateOne({ _id: userId }, { $set: { totpEnabled: false }, $unset: { totpSecret: 1, totpLastStep: 1, totpRecoveryHash: 1 } });
  await AuditLog.create({ actorId: userId, action: '2fa.recovery-used', target: String(userId), ip });
  return true;
}
const GOOGLE_NEEDS_PASSWORD = 'This account uses two-step sign-in. Sign in with your password and code.';

router.post('/auth/login', authLimiter, loginAccountLimiter, asyncHandler(async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const { email, password, code } = parsed.data;
  const user = await User.findOne({ email });
  // Always run one bcrypt compare so response time does not reveal whether the email is registered.
  const ok = await verifyPassword(password, user?.passwordHash || DUMMY_HASH);
  if (!user || user.status !== 'active') {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (!user.passwordHash) {
    return res.status(401).json({
      error: 'This account was created with Google sign-in. Please use Continue with Google.',
    });
  }
  if (!user.emailVerified || !ok) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  if (user.totpEnabled) {
    if (!code) return res.status(401).json({ error: 'Enter the 6-digit code from your authenticator app.', code: 'TOTP_REQUIRED' });
    if (!(await passesSecondStep(String(user._id), code, req.ip))) {
      return res.status(401).json({ error: 'That code is not correct.', code: 'TOTP_REQUIRED' });
    }
  }
  const refresh = newToken();
  await RefreshToken.create({
    userId: user._id,
    tokenHash: tokenHash(refresh),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
  });
  issueSession(res, user, refresh);
  return res.json({ user: { id: user._id, email: user.email, role: user.role } });
}));

// ==========================================
// Google OAuth 2.0 / OpenID Connect Endpoints
// ==========================================

router.get('/auth/google', authLimiter, (req, res) => {
  const frontendUrl = requireUrl('FRONTEND_URL', 'http://localhost:3000');
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.redirect(`${frontendUrl}/login?error=google_not_configured`);
  }
  const redirect = safeRedirectPath(req.query.redirect, '/loans');
  const state = generateOAuthState(redirect);
  res.cookie('oauth_state', state, getCookieOptions(15 * 60 * 1000));
  const url = getGoogleAuthUrl(state);
  return res.redirect(url);
});

router.get('/auth/google/callback', authLimiter, asyncHandler(async (req, res) => {
  const frontendUrl = requireUrl('FRONTEND_URL', 'http://localhost:3000');

  // 1. Handle user cancellation or error from Google
  if (req.query.error) {
    const errorParam = req.query.error === 'access_denied' ? 'google_cancelled' : 'google_error';
    return res.redirect(`${frontendUrl}/login?error=${errorParam}`);
  }

  const code = req.query.code;
  const state = req.query.state;

  if (typeof code !== 'string' || typeof state !== 'string') {
    return res.redirect(`${frontendUrl}/login?error=invalid_callback`);
  }

  // 2. Validate state to prevent CSRF
  const verifiedState = verifyOAuthState(state);
  const cookieState = req.cookies?.oauth_state;
  res.clearCookie('oauth_state', getCookieOptions(0));

  if (!verifiedState || !cookieState || cookieState !== state) {
    return res.redirect(`${frontendUrl}/login?error=invalid_state`);
  }

  try {
    // 3. Exchange code for Google ID token
    const tokens = await exchangeCodeForTokens(code);
    const payload = await verifyGoogleIdToken(tokens.id_token);

    // 4. Safely handle/link user
    const { user, isNew } = await handleGoogleIdentity(payload);
    const source = signupSource(req);
    if (isNew && source) await User.updateOne({ _id: user._id }, { $set: { signupSource: source } });

    if (user.totpEnabled) return res.redirect(`${frontendUrl}/login?error=two_step_required`);

    // 5. Establish session
    const refresh = newToken();
    await RefreshToken.create({
      userId: user._id,
      tokenHash: tokenHash(refresh),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
    });
    issueSession(res, user, refresh);

    const safeDestination = safeRedirectPath(verifiedState.redirect, '/loans');
    return res.redirect(`${frontendUrl}${safeDestination}`);
  } catch (err: any) {
    console.error('Google OAuth callback error:', err?.message || err);
    return res.redirect(`${frontendUrl}/login?error=auth_failed`);
  }
}));

router.post('/auth/google/token', authLimiter, asyncHandler(async (req, res) => {
  const schema = z.object({
    credential: z.string().min(1).optional(),
    idToken: z.string().min(1).optional(),
  }).refine((data) => data.credential || data.idToken, {
    message: 'Either credential or idToken is required',
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  }

  const rawToken = parsed.data.credential || parsed.data.idToken!;

  try {
    const payload = await verifyGoogleIdToken(rawToken);
    const { user, isNew } = await handleGoogleIdentity(payload);
    const source = signupSource(req);
    if (isNew && source) await User.updateOne({ _id: user._id }, { $set: { signupSource: source } });
    if (user.totpEnabled) return res.status(401).json({ error: GOOGLE_NEEDS_PASSWORD });

    const refresh = newToken();
    await RefreshToken.create({
      userId: user._id,
      tokenHash: tokenHash(refresh),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
    });
    issueSession(res, user, refresh);

    return res.json({
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        profile: user.profile,
      },
    });
  } catch (err: any) {
    return res.status(401).json({ error: err?.message || 'Google token verification failed' });
  }
}));

// ==========================================
// Session Refresh, Logout, and Recovery
// ==========================================

// Dedicated per-IP limiter so /auth/refresh does not share authLimiter with /auth/login.
router.post('/auth/refresh', refreshLimiter, asyncHandler(async (req, res) => {
  const refresh = req.cookies?.refresh_token;
  if (!refresh) {
    clearSession(res);
    return res.status(401).json({ error: 'Session expired' });
  }
  const existing = await RefreshToken.findOneAndUpdate(
    { tokenHash: tokenHash(refresh), revoked: false, expiresAt: { $gt: new Date() } },
    { $set: { revoked: true } },
    { new: false },
  );
  if (!existing) {
    // A token that was already rotated coming back means two people hold this sign-in, so end all of it.
    // The few seconds of grace cover two tabs refreshing at once.
    const reused = await RefreshToken.findOne({ tokenHash: tokenHash(refresh), revoked: true });
    if (reused && Date.now() - reused.updatedAt.getTime() > 10_000) {
      await RefreshToken.updateMany({ familyId: reused.familyId ?? String(reused._id), revoked: false }, { $set: { revoked: true } });
    }
    clearSession(res);
    return res.status(401).json({ error: 'Session expired' });
  }
  const user = await User.findById(existing.userId)
    .select('_id email role status emailVerified sessionVersion');
  if (!user || user.status !== 'active' || !user.emailVerified) {
    clearSession(res);
    return res.status(401).json({ error: 'Session expired' });
  }
  const nextRefresh = newToken();
  await RefreshToken.create({
    userId: user._id,
    tokenHash: tokenHash(nextRefresh),
    familyId: existing.familyId ?? String(existing._id),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
  });
  issueSession(res, user, nextRefresh);
  return res.json({ user: { id: user._id, email: user.email, role: user.role } });
}));

router.post('/auth/logout', asyncHandler(async (req, res) => {
  const refresh = req.cookies?.refresh_token;
  if (refresh) await RefreshToken.updateOne({ tokenHash: tokenHash(refresh) }, { $set: { revoked: true } });
  clearSession(res);
  return res.status(204).end();
}));

router.post('/auth/sessions/revoke', authMiddleware, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user!.id }, { $inc: { sessionVersion: 1 } });
  await RefreshToken.updateMany({ userId: req.user!.id, revoked: false }, { $set: { revoked: true } });
  clearSession(res);
  return res.status(204).end();
}));

router.post('/auth/password-reset/request', authLimiter, emailSendLimiter, asyncHandler(async (req, res) => {
  const parsed = z.object({ email: emailSchema }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed' });
  const user = await User.findOne({ email: parsed.data.email, status: 'active' });
  if (user && user.authProvider === 'local') {
    const token = newToken();
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: tokenHash(token),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });
    try {
      await sendPasswordResetEmail(user.email, token);
    } catch (error) {
      console.error('Password reset delivery failed', error);
      await PasswordResetToken.deleteOne({ userId: user._id });
    }
  }
  return res.status(202).json({ message: 'If the account exists, password reset instructions will be sent.' });
}));

router.post('/auth/password-reset/confirm', authLimiter, asyncHandler(async (req, res) => {
  const parsed = z.object({
    token: z.string().min(1),
    password: z.string().min(8).max(128),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const reset = await PasswordResetToken.findOneAndUpdate(
    { tokenHash: tokenHash(parsed.data.token), used: false, expiresAt: { $gt: new Date() } },
    { $set: { used: true } },
    { new: false },
  );
  if (!reset) return res.status(400).json({ error: 'Reset link is invalid or expired' });
  const passwordHash = await hashPassword(parsed.data.password);
  const user = await User.findByIdAndUpdate(
    reset.userId,
    { $set: { passwordHash, authProvider: 'local', emailVerified: true }, $inc: { sessionVersion: 1 } },
    { new: true },
  );
  if (!user) return res.status(400).json({ error: 'Reset link is invalid or expired' });
  await RefreshToken.updateMany({ userId: user._id, revoked: false }, { $set: { revoked: true } });
  clearSession(res);

  // Send security notification about password change
  try {
    await sendSecurityNotification(
      user.email,
      'Your ClearPath account password was successfully changed. All prior active sessions have been signed out for security.',
    );
  } catch (mailErr) {
    // Non-blocking notification
  }

  return res.json({ message: 'Password updated. Sign in with your new password.' });
}));

router.patch('/auth/preferences', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = z.object({
    country: z.string().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
    currency: z.string().toUpperCase().refine(isIsoCurrency, 'Unsupported currency').optional(),
  }).refine((v) => v.country || v.currency).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed' });
  const set: Record<string, string> = {};
  if (parsed.data.country) set['preferences.country'] = parsed.data.country;
  if (parsed.data.currency) set['preferences.currency'] = parsed.data.currency;
  const user = await User.findByIdAndUpdate(req.user!.id, { $set: set }, { new: true })
    .select('-passwordHash -sessionVersion');
  if (!user) return res.status(404).json({ error: 'Not found' });
  return res.json({ user });
}));

// The auth middleware already loaded the user; answer from it instead of reading it again.
const currentUser = (_req: Request, res: Response) => {
  const doc = res.locals.sessionUser;
  const { sessionVersion: _omit, ...user } = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return res.json({ user });
};

router.get('/auth/me', authMiddleware, currentUser);

// Like /auth/me, but a visitor with no session cookies gets 200 { user: null } instead of a 401,
// so the browser does not run a pointless token refresh on every page for signed-out people.
router.get('/auth/session', (req, res, next) => {
  if (!req.cookies?.access_token && !req.cookies?.refresh_token && !req.headers.authorization) return res.json({ user: null });
  return next();
}, authMiddleware, currentUser);

export const authRouter = router;
