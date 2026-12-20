import crypto from 'crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authMiddleware, hasRole, verifyPassword } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { audit } from '../middleware/audit';
import { ActionItem } from '../models/Actions';
import { AnalyticsEvent } from '../models/AnalyticsEvent';
import { Loan } from '../models/Loan';
import { Feedback } from '../models/Metric';
import { Notification, Reminder } from '../models/Notifications';
import { FederalAnalysis, GraduationPlan, WindfallScenario } from '../models/Planning';
import { BorrowerProfile } from '../models/Programs';
import { RefreshToken } from '../models/RefreshToken';
import { Scenario } from '../models/Scenario';
import { EmailVerificationToken, PasswordResetToken } from '../models/Token';
import { User } from '../models/User';
import { sendSecurityNotification } from '../services/mailer';
import { matchingStep, newSecret } from '../services/totp';
import { clearSession } from './auth';

const router = Router();
// Keyed by account (use after authMiddleware): stops a borrowed session guessing the password or code.
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, standardHeaders: true, legacyHeaders: false, skipSuccessfulRequests: true, keyGenerator: (req) => req.user!.id });
const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

// Everything stored against a person's id. A new per-user model belongs in this list.
const OWNED = [Loan, Scenario, FederalAnalysis, GraduationPlan, WindfallScenario, ActionItem, Reminder, Notification, BorrowerProfile, AnalyticsEvent, Feedback] as unknown as Array<{
  modelName: string;
  find: (f: object) => PromiseLike<unknown[]>;
  deleteMany: (f: object) => PromiseLike<unknown>;
}>;

router.get('/account/export', authMiddleware, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user!.id).select('-passwordHash -sessionVersion');
  const data: Record<string, unknown> = { exportedAt: new Date().toISOString(), account: user };
  for (const model of OWNED) data[model.modelName] = await model.find({ userId: req.user!.id });
  res.setHeader('Content-Disposition', 'attachment; filename="clearpath-my-data.json"');
  res.setHeader('Cache-Control', 'private, no-store');
  return res.json(data);
}));

router.delete('/account', authMiddleware, limiter, asyncHandler(async (req, res) => {
  const parsed = z.object({ confirm: z.string().min(1).max(254) }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Confirm with your password or email address.' });
  const user = await User.findById(req.user!.id).select('email role passwordHash');
  if (!user) return res.status(404).json({ error: 'Not found' });
  if (user.role !== 'USER') return res.status(409).json({ error: 'Administrator accounts cannot be deleted here. Ask a super admin to remove the role first.' });
  // Accounts with a password prove it again; Google-only accounts type their email address.
  const ok = user.passwordHash
    ? await verifyPassword(parsed.data.confirm, user.passwordHash)
    : parsed.data.confirm.trim().toLowerCase() === user.email;
  // 403, not 401: a 401 would make the browser try to refresh the session.
  if (!ok) return res.status(403).json({ error: user.passwordHash ? 'That password is not correct.' : 'That is not your email address.' });
  const filter = { userId: user._id };
  for (const model of OWNED) await model.deleteMany(filter);
  await Promise.all([RefreshToken.deleteMany(filter), EmailVerificationToken.deleteMany(filter), PasswordResetToken.deleteMany(filter)]);
  await User.deleteOne({ _id: user._id });
  clearSession(res);
  return res.status(204).end();
}));

// ---------- two-step sign-in for staff accounts
const staff = [authMiddleware, limiter, hasRole('CONTENT_ADMIN', 'HR_ADMIN', 'SUPPORT_ADMIN', 'ADMIN', 'SUPER_ADMIN')];
const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/) });
const passwordSchema = z.object({ password: z.string().min(1).max(128) });
const badPassword = { error: 'That password is not correct.' };
// Tells the owner; a mail failure must not undo the change.
const notify = (email: string, message: string) => sendSecurityNotification(email, message).catch((error) => console.error('Security email failed', error));
const badCode = { error: 'That code is not correct. Check the time on your phone and try the newest code.' };

router.post('/account/2fa/setup', ...staff, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user!.id).select('email totpEnabled passwordHash');
  if (!user) return res.status(404).json({ error: 'Not found' });
  if (user.totpEnabled) return res.status(409).json({ error: 'Two-step sign-in is already on.' });
  if (!user.passwordHash) return res.status(409).json({ error: 'You sign in with Google, so turn on 2-Step Verification in your Google account instead.' });
  // 403, not 401: a 401 would make the browser try to refresh the session.
  const parsed = passwordSchema.safeParse(req.body);
  if (!parsed.success || !(await verifyPassword(parsed.data.password, user.passwordHash))) return res.status(403).json(badPassword);
  const secret = newSecret();
  await User.updateOne({ _id: user._id }, { $set: { totpSecret: secret } });
  return res.json({ secret, uri: `otpauth://totp/ClearPath:${encodeURIComponent(user.email)}?secret=${secret}&issuer=ClearPath` });
}));

// Nothing is switched on until a code from the app proves the secret was saved.
router.post('/account/2fa/enable', ...staff, asyncHandler(async (req, res) => {
  const parsed = codeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json(badCode);
  const user = await User.findById(req.user!.id).select('email totpEnabled +totpSecret');
  if (!user?.totpSecret || user.totpEnabled) return res.status(409).json({ error: 'Start the setup again.' });
  const step = matchingStep(user.totpSecret, parsed.data.code);
  if (step === null) return res.status(422).json(badCode);
  const recoveryCode = crypto.randomBytes(10).toString('hex');
  await User.updateOne({ _id: user._id }, { $set: { totpEnabled: true, totpLastStep: step, totpRecoveryHash: sha256(recoveryCode) } });
  // Sign out other devices; this one stays signed in.
  await RefreshToken.updateMany({ userId: user._id, tokenHash: { $ne: sha256(String(req.cookies?.refresh_token ?? '')) } }, { $set: { revoked: true } });
  await audit(req, '2fa.enabled', String(user._id));
  await notify(user.email, 'Two-step sign-in was turned on for your ClearPath account.');
  return res.json({ recoveryCode });
}));

router.post('/account/2fa/disable', authMiddleware, limiter, asyncHandler(async (req, res) => {
  const parsed = codeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json(badCode);
  const user = await User.findById(req.user!.id).select('email passwordHash totpEnabled +totpSecret +totpLastStep');
  if (!user?.totpEnabled || !user.totpSecret) return res.status(409).json({ error: 'Two-step sign-in is not on.' });
  const password = passwordSchema.safeParse(req.body);
  if (!password.success || !(await verifyPassword(password.data.password, user.passwordHash ?? ''))) return res.status(403).json(badPassword);
  if (matchingStep(user.totpSecret, parsed.data.code, user.totpLastStep) === null) return res.status(422).json(badCode);
  await User.updateOne({ _id: user._id }, { $set: { totpEnabled: false }, $unset: { totpSecret: 1, totpLastStep: 1, totpRecoveryHash: 1 } });
  await audit(req, '2fa.disabled', String(user._id));
  await notify(user.email, 'Two-step sign-in was turned off for your ClearPath account.');
  return res.json({ disabled: true });
}));

export const accountRouter = router;
