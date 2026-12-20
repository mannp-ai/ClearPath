import 'dotenv/config';
import express from 'express';
import { connectDB, ensureIndexes } from './config/db';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { authRouter } from './routes/auth';
import { accountRouter } from './routes/account';
import { adminRouter } from './routes/admin';
import { cmsRouter } from './routes/cms';
import { loanRouter } from './routes/loans';
import { scenarioRouter } from './routes/scenarios';
import { refinancingRouter } from './routes/refinancing';
import { repaymentRouter } from './routes/repayment';
import { federalRouter } from './routes/federal';
import { plannerRouter } from './routes/planner';
import { windfallRouter } from './routes/windfall';
import { programsRouter } from './routes/programs';
import { actionsRouter } from './routes/actions';
import { notificationsRouter } from './routes/notifications';
import { billingRouter } from './routes/billing';
import { reportsRouter } from './routes/reports';
import { metricsRouter } from './routes/metrics';
import { recordError } from './services/metrics';
import { secretsMatch } from './services/notifications/service';

const app = express();
// Behind Render/Vercel's proxy every request would otherwise share the proxy IP, so the auth rate limit
// would lock out all users together (and express-rate-limit logs ERR_ERL_UNEXPECTED_X_FORWARDED_FOR).
// With the Vercel rewrite in front of Render the live API needs TRUST_PROXY_HOPS=4 (Vercel plus Render's own proxies).
if (process.env.NODE_ENV === 'production') app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS) || 1);
// The API can also be called directly, through fewer proxies than the web app's rewrite, and then the caller could
// choose their own "IP". With PROXY_SECRET set, requests without it count only DIRECT_PROXY_HOPS from the right.
if (process.env.NODE_ENV === 'production' && process.env.PROXY_SECRET) {
  const directHops = Math.max(1, Number(process.env.DIRECT_PROXY_HOPS) || (Number(process.env.TRUST_PROXY_HOPS) || 1) - 1);
  app.use((req, _res, next) => {
    const forwarded = req.headers['x-forwarded-for'];
    if (typeof forwarded === 'string' && !secretsMatch(req.header('x-clearpath-proxy'), process.env.PROXY_SECRET)) {
      req.headers['x-forwarded-for'] = forwarded.split(',').slice(-directHops).join(',');
    }
    next();
  });
}
app.use(helmet());

const corsOrigins = (process.env.CORS_ORIGINS || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000'))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server or requests without Origin header (e.g. mobile/curl)
    if (!origin) return callback(null, true);
    if (corsOrigins.includes(origin) || corsOrigins.includes('*')) {
      return callback(null, true);
    }
    // Allow only this project's Vercel preview deployments if configured (never arbitrary *.vercel.app)
    const previewSlug = (process.env.VERCEL_PROJECT_SLUG || 'clearpath').replace(/[^a-z0-9-]/gi, '');
    const previewPattern = new RegExp(`^https://${previewSlug}(?:-[a-z0-9-]+)?\\.vercel\\.app$`, 'i');
    if (process.env.ALLOW_VERCEL_PREVIEWS === 'true' && previewPattern.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
}));

// Defense-in-depth CSRF check: reject state-changing cookie-authenticated browser requests from untrusted origins.
app.use('/api', (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.headers.origin;
  const hasSessionCookie = Boolean(req.cookies?.access_token || req.cookies?.refresh_token);
  if (origin && hasSessionCookie) {
    const previewSlug = (process.env.VERCEL_PROJECT_SLUG || 'clearpath').replace(/[^a-z0-9-]/gi, '');
    const previewPattern = new RegExp(`^https://${previewSlug}(?:-[a-z0-9-]+)?\\.vercel\\.app$`, 'i');
    const allowed = corsOrigins.includes(origin) || corsOrigins.includes('*') || (process.env.ALLOW_VERCEL_PREVIEWS === 'true' && previewPattern.test(origin));
    if (!allowed) return res.status(403).json({ error: 'Cross-origin request rejected' });
  }
  return next();
});

// File uploads need more room; the general parser below skips bodies that are already read.
app.use(['/api/v1/cms/uploads', '/api/cms/uploads'], express.json({ limit: '4200kb' }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => res.json({ status: 'ok', version: '1.0.0' }));

// Broad per-IP ceiling for every API route (auth routes also have their own, stricter limit).
// shortcut: in-memory counter, so it is per instance; move to a shared store if the backend scales out.
if (process.env.NODE_ENV !== 'test') {
  app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 300, standardHeaders: true, legacyHeaders: false }));
}

// Serverless DB connection middleware (reuses the cached connection; 503 if unavailable)
app.use(async (_req, res, next) => {
  if (process.env.NODE_ENV === 'test') return next();
  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error('Database unavailable', err);
    return res.status(503).json({ error: 'Service temporarily unavailable' });
  }
});
app.use('/api/v1', authRouter);
app.use('/api', authRouter);
app.use('/api/v1', accountRouter);
app.use('/api/v1', adminRouter);
app.use('/api', adminRouter);
app.use('/api/v1', loanRouter);
app.use('/api', loanRouter);
app.use('/api/v1', scenarioRouter);
app.use('/api/v1', refinancingRouter);
app.use('/api/v1', repaymentRouter);
app.use('/api', scenarioRouter);
app.use('/api', refinancingRouter);
app.use('/api', repaymentRouter);
app.use('/api/v1', federalRouter);
app.use('/api', federalRouter);
app.use('/api/v1', plannerRouter);
app.use('/api', plannerRouter);
app.use('/api/v1', windfallRouter);
app.use('/api', windfallRouter);
app.use('/api/v1', programsRouter);
app.use('/api', programsRouter);
app.use('/api/v1', actionsRouter);
app.use('/api', actionsRouter);
app.use('/api/v1', notificationsRouter);
app.use('/api', notificationsRouter);
app.use('/api/v1', billingRouter);
app.use('/api', billingRouter);
app.use('/api/v1', reportsRouter);
app.use('/api', reportsRouter);
app.use('/api/v1', metricsRouter);
app.use('/api/v1', cmsRouter);
app.use('/api', cmsRouter);

app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' });
  if (err?.message?.includes('CORS')) {
    return res.status(403).json({ error: err.message });
  }
  console.error(err);
  recordError(`api ${req.method} ${req.baseUrl}${req.route?.path ?? ''}`, `${err?.name}: ${err?.message}`);
  res.status(500).json({ error: 'Internal server error' });
});

const port = Number(process.env.PORT || 4000);
if (require.main === module) {
  if (!process.env.JWT_ACCESS_SECRET || process.env.JWT_ACCESS_SECRET.length < 32) {
    throw new Error('JWT_ACCESS_SECRET must be configured with at least 32 characters');
  }
  if (!process.env.CORS_ORIGINS && process.env.NODE_ENV === 'production') {
    throw new Error('CORS_ORIGINS must be configured in production');
  }
  connectDB().then(async () => {
    await ensureIndexes();
    app.listen(port, () => console.log(`ClearPath backend on ${port}`));
  }).catch(() => process.exit(1));
}

export default app;
