import { Router } from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { authMiddleware, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { Feedback } from '../models/Metric';
import { bump, buildReport, cleanPath, cleanSource, dailyText, dayOf, describeAgent, hourOf, isBot, recordError, speedBucket } from '../services/metrics';
import { sendPlain } from '../services/mailer';
import { secretsMatch } from '../services/notifications/service';

const router = Router();
// Per address. Many students share one mobile-network address, so page views get plenty of room.
const limit = (max: number) => (process.env.NODE_ENV === 'test' ? [] : [rateLimit({ windowMs: 10 * 60 * 1000, max, standardHeaders: false, legacyHeaders: false })]);

router.post('/metrics/view', ...limit(600), asyncHandler(async (req, res) => {
  const ua = String(req.headers['user-agent'] ?? '');
  if (isBot(ua)) return res.status(204).end();
  const speed = speedBucket(req.body?.speed);
  if (speed) await bump('speed', speed);
  const path = cleanPath(req.body?.path);
  if (path) {
    const counts = [bump('view', path), bump('hour', hourOf())];
    if (req.body?.first === true) {
      const { device, browser, system } = describeAgent(ua);
      counts.push(bump('visit', cleanSource(req.body?.source) ?? 'direct'), bump('entry', path), bump('device', device), bump('browser', browser), bump('system', system));
    }
    await Promise.all(counts);
  }
  return res.status(204).end();
}));

router.post('/metrics/error', ...limit(30), asyncHandler(async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.slice(0, 500) : '';
  if (message) await recordError(`web ${cleanPath(req.body?.path) ?? '?'}`, message);
  return res.status(204).end();
}));

// Signed-in feedback is linked to the account so it is exported and deleted with it.
function viewerId(token: unknown): string | undefined {
  try {
    const payload = jwt.verify(String(token), process.env.JWT_ACCESS_SECRET!, { algorithms: ['HS256'] });
    return typeof payload === 'string' ? undefined : payload.sub;
  } catch {
    return undefined;
  }
}

router.post('/feedback', ...limit(10), asyncHandler(async (req, res) => {
  const parsed = z.object({ rating: z.coerce.number().int().min(1).max(5), message: z.string().trim().max(1000).default(''), page: z.string().max(130).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Choose a rating from 1 to 5.' });
  if (await Feedback.countDocuments({ createdAt: { $gte: new Date(Date.now() - 86400000) } }) >= 500) return res.status(503).json({ error: 'Feedback is not being accepted right now. Please try again later.' });
  const { rating, message, page } = parsed.data;
  await Feedback.create({ rating, message, page: cleanPath(page) ?? '', userId: viewerId(req.cookies?.access_token) });
  return res.status(201).json({ received: true });
}));

router.get('/admin/reports', authMiddleware, requireRole('ADMIN', 'SUPER_ADMIN'), asyncHandler(async (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 7));
  res.setHeader('Cache-Control', 'private, no-store');
  return res.json(await buildReport(Math.floor(days)));
}));

// Called once a day by the scheduler with the shared secret. Reports the day that has just ended.
router.post('/internal/reports/daily', asyncHandler(async (req, res) => {
  if (!secretsMatch(req.header('x-jobs-secret'), process.env.JOBS_SECRET)) return res.status(401).json({ error: 'Unauthorized' });
  const to = process.env.REPORT_EMAIL || process.env.ENQUIRY_NOTIFY_EMAIL;
  if (!to) return res.json({ sent: false, reason: 'REPORT_EMAIL is not set' });
  const yesterday = new Date(Date.now() - 86400000);
  const report = await buildReport(7, yesterday);
  // buildReport lists newest first; the email is about the newest day.
  await sendPlain(to, `ClearPath daily report ${dayOf(yesterday)}`, dailyText({ ...report, daily: [report.daily[0]] }));
  return res.json({ sent: true });
}));

export const metricsRouter = router;
