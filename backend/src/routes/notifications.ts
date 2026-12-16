import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { audit } from '../middleware/audit';
import { requirePro } from '../middleware/entitlements';
import { Notification, REMINDER_TYPES, Reminder, RuleChange } from '../models/Notifications';
import { BorrowerProfile } from '../models/Programs';
import { evaluateUserReminders, notifyRuleChange, runScheduledJob, secretsMatch } from '../services/notifications/service';
import { ID_PARAM_ERROR, httpsUrl, isoDate, mongoId } from './shared';

const router = Router();
const MAX_REMINDERS = 200;

const reminderSchema = z.object({
  title: z.string().trim().min(1).max(200),
  note: z.string().trim().max(600).optional(),
  type: z.enum(REMINDER_TYPES).optional(),
  // The browser sends the moment in UTC (it converts from the person's local time).
  remindAt: z.string().datetime(),
  repeat: z.enum(['none', 'monthly', 'yearly']).optional(),
  enabled: z.boolean().optional(),
}).strict();

router.get('/reminders', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  res.json({ reminders: await Reminder.find({ userId: req.user!.id }).sort({ remindAt: 1 }).limit(MAX_REMINDERS) });
}));

router.post('/reminders', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  const parsed = reminderSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (await Reminder.countDocuments({ userId: req.user!.id }) >= MAX_REMINDERS) return res.status(409).json({ error: `You can keep at most ${MAX_REMINDERS} reminders` });
  const reminder = await Reminder.create({ ...parsed.data, remindAt: new Date(parsed.data.remindAt), userId: req.user!.id });
  return res.status(201).json({ reminder });
}));

router.patch('/reminders/:id', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const parsed = reminderSchema.partial().refine((v) => Object.keys(v).length > 0, 'Nothing to update').safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const set: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.remindAt) { set.remindAt = new Date(parsed.data.remindAt); set.lastFiredAt = undefined; }
  const reminder = await Reminder.findOneAndUpdate({ _id: req.params.id, userId: req.user!.id }, { $set: set }, { new: true, runValidators: true });
  return reminder ? res.json({ reminder }) : res.status(404).json(ID_PARAM_ERROR);
}));

router.delete('/reminders/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const removed = await Reminder.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  return removed ? res.json({ ok: true }) : res.status(404).json(ID_PARAM_ERROR);
}));

// Evaluating on request means reminders still arrive when no background job runs (the free host sleeps).
router.get('/notifications', authMiddleware, asyncHandler(async (req, res) => {
  await evaluateUserReminders(req.user!.id);
  const [items, unread] = await Promise.all([
    Notification.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(100),
    Notification.countDocuments({ userId: req.user!.id, readAt: { $exists: false } }),
  ]);
  res.json({ notifications: items, unread });
}));

router.post('/notifications/read-all', authMiddleware, asyncHandler(async (req, res) => {
  const result = await Notification.updateMany({ userId: req.user!.id, readAt: { $exists: false } }, { $set: { readAt: new Date() } });
  res.json({ updated: result.modifiedCount });
}));

router.post('/notifications/:id/read', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const item = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user!.id }, { $set: { readAt: new Date() } }, { new: true });
  return item ? res.json({ notification: item }) : res.status(404).json(ID_PARAM_ERROR);
}));

router.delete('/notifications/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const removed = await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  return removed ? res.json({ ok: true }) : res.status(404).json(ID_PARAM_ERROR);
}));

const prefsSchema = z.object({ inApp: z.boolean().optional(), email: z.boolean().optional(), timezone: z.string().max(60).refine((tz) => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } }, 'Unknown timezone').optional() }).strict();

router.get('/notifications/preferences', authMiddleware, asyncHandler(async (req, res) => {
  const profile = await BorrowerProfile.findOne({ userId: req.user!.id }).select('notifications');
  res.json({ preferences: { inApp: profile?.notifications?.inApp ?? true, email: profile?.notifications?.email ?? false, timezone: profile?.notifications?.timezone ?? 'UTC' } });
}));

router.put('/notifications/preferences', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = prefsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const set = Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [`notifications.${k}`, v]));
  const profile = await BorrowerProfile.findOneAndUpdate({ userId: req.user!.id }, { $set: set, $setOnInsert: { userId: req.user!.id } }, { upsert: true, new: true, runValidators: true });
  return res.json({ preferences: profile.notifications });
}));

// Called by an external scheduler (for example a free cron service) with a shared secret. Not user-facing.
router.post('/internal/jobs/run', asyncHandler(async (req, res) => {
  if (!secretsMatch(req.header('x-jobs-secret'), process.env.JOBS_SECRET)) return res.status(401).json({ error: 'Unauthorized' });
  return res.json(await runScheduledJob());
}));

// ---------- administrators publish verified rule changes ----------
const admin = [authMiddleware, requireRole('ADMIN', 'SUPER_ADMIN')];
const ruleChangeSchema = z.object({
  ruleVersionId: z.string().min(1).max(80),
  summary: z.string().trim().min(1).max(200),
  whatChanged: z.string().trim().min(1).max(1500),
  effectiveDate: isoDate,
  whyReview: z.string().trim().min(1).max(600),
  sourceUrl: httpsUrl, // no official source, no alert
}).strict();

router.get('/admin/rule-changes', ...admin, asyncHandler(async (_req, res) => res.json({ changes: await RuleChange.find().sort({ createdAt: -1 }).limit(100) })));

router.post('/admin/rule-changes', ...admin, asyncHandler(async (req, res) => {
  const parsed = ruleChangeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const change = await RuleChange.create({ ...parsed.data, effectiveDate: new Date(`${parsed.data.effectiveDate}T00:00:00Z`), publishedBy: req.user!.id });
  const notified = await notifyRuleChange(String(change._id));
  await audit(req, 'rule-change.publish', String(change._id), { notified });
  return res.status(201).json({ change: { ...change.toObject(), notified } });
}));

export const notificationsRouter = router;
