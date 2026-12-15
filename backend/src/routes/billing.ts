import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { AuditLog } from '../models/AuditLog';
import { User } from '../models/User';
import { mongoId } from './shared';

const router = Router();

// What the person's plan is. There is no payment provider: Pro is switched on by an administrator.
router.get('/billing/status', authMiddleware, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user!.id).select('plan proUntil proRequestedAt');
  res.json({
    plan: req.user!.pro ? 'pro' : 'free',
    pro: req.user!.pro,
    proUntil: user?.proUntil ?? null,
    requested: !!user?.proRequestedAt,
    paymentsEnabled: false,
  });
}));

// Records interest in Pro. Nothing is charged and nothing is unlocked by this.
router.post('/billing/request-pro', authMiddleware, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user!.id, proRequestedAt: { $exists: false } }, { $set: { proRequestedAt: new Date() } });
  res.json({ requested: true });
}));

const planSchema = z.object({
  plan: z.enum(['free', 'pro']),
  proUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((s) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s); }, 'Not a real date').optional(),
}).strict();

router.put('/admin/users/:id/plan', authMiddleware, requireRole('ADMIN', 'SUPER_ADMIN'), asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const parsed = planSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const { plan, proUntil } = parsed.data;
  const update = plan === 'pro'
    ? { $set: { plan, ...(proUntil ? { proUntil: new Date(`${proUntil}T23:59:59Z`) } : {}) }, ...(proUntil ? {} : { $unset: { proUntil: 1 as const } }) }
    : { $set: { plan }, $unset: { proUntil: 1 as const } };
  const user = await User.findByIdAndUpdate(req.params.id, update, { new: true }).select('email plan proUntil');
  if (!user) return res.status(404).json({ error: 'Not found' });
  await AuditLog.create({ actorId: req.user!.id, action: 'plan.changed', target: String(user._id), metadata: { plan, proUntil: proUntil ?? null }, ip: req.ip });
  return res.json({ user: { _id: user._id, email: user.email, plan: user.plan, proUntil: user.proUntil ?? null } });
}));

export const billingRouter = router;
