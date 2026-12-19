import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { AuditLog } from '../models/AuditLog';
import { User } from '../models/User';
import { createOrder, fetchOrder, paymentsEnabled, PRICES, validSignature, type Period } from '../services/razorpay';
import { mongoId } from './shared';

const router = Router();

// What the person's plan is.
router.get('/billing/status', authMiddleware, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user!.id).select('plan proUntil proRequestedAt');
  res.json({
    plan: req.user!.pro ? 'pro' : 'free',
    pro: req.user!.pro,
    proUntil: user?.proUntil ?? null,
    requested: !!user?.proRequestedAt,
    paymentsEnabled: paymentsEnabled(),
  });
}));

// Records interest in Pro. Nothing is charged and nothing is unlocked by this.
router.post('/billing/request-pro', authMiddleware, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.user!.id, proRequestedAt: { $exists: false } }, { $set: { proRequestedAt: new Date() } });
  res.json({ requested: true });
}));

// Public, so the pricing page can say the right thing to visitors.
router.get('/billing/config', (_req, res) => res.json({ paymentsEnabled: paymentsEnabled() }));

const OFF = { error: 'Payments are not switched on yet.' };
const UNAVAILABLE = { error: 'The payment service did not answer. You have not been charged twice; please try again in a minute.' };

router.post('/billing/checkout', authMiddleware, asyncHandler(async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json(OFF);
  const parsed = z.object({ period: z.enum(['monthly', 'yearly']) }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Choose monthly or yearly.' });
  const order = await createOrder(req.user!.id, parsed.data.period).catch(() => null);
  if (!order) return res.status(502).json(UNAVAILABLE);
  return res.json({ keyId: process.env.RAZORPAY_KEY_ID, orderId: order.id, amount: order.amount, currency: order.currency });
}));

// Pro is given only after the signature is right AND Razorpay itself says this person's order is paid in full.
// shortcut: no webhook, so someone who closes the tab mid-payment is switched on by an admin; add one before scaling.
const paid = z.object({
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/).max(60),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/).max(60),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});
router.post('/billing/verify', authMiddleware, asyncHandler(async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json(OFF);
  const parsed = paid.safeParse(req.body);
  if (!parsed.success || !validSignature(parsed.data.razorpay_order_id, parsed.data.razorpay_payment_id, parsed.data.razorpay_signature)) {
    return res.status(400).json({ error: 'This payment could not be verified.' });
  }
  const order = await fetchOrder(parsed.data.razorpay_order_id).catch(() => null);
  if (!order) return res.status(502).json(UNAVAILABLE);
  const price = PRICES[order.notes?.period as Period];
  if (order.notes?.userId !== req.user!.id || !price || order.amount !== price.amount || order.currency !== 'INR') {
    return res.status(400).json({ error: 'This payment could not be verified.' });
  }
  if (order.status !== 'paid') return res.status(409).json({ error: 'The payment is still processing. Try again in a minute.' });

  const user = await User.findById(req.user!.id).select('plan proUntil razorpayOrders');
  if (!user) return res.status(404).json({ error: 'Not found' });
  // A pass with no end date was granted by an admin; paying must not shorten it.
  const open = user.plan === 'pro' && !user.proUntil;
  const from = Math.max(Date.now(), user.proUntil?.getTime() ?? 0);
  const proUntil = open ? null : new Date(from + price.days * 86400000);
  // Filtering on the order id means the same payment can never add time twice.
  const result = await User.updateOne(
    { _id: user._id, razorpayOrders: { $ne: order.id } },
    { $set: { plan: 'pro', ...(proUntil ? { proUntil } : {}) }, $addToSet: { razorpayOrders: order.id } },
  );
  if (result.modifiedCount) await AuditLog.create({ actorId: req.user!.id, action: 'plan.purchased', target: String(user._id), metadata: { orderId: order.id, period: order.notes.period, amount: order.amount }, ip: req.ip });
  return res.json({ pro: true });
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
