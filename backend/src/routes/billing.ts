import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { AuditLog } from '../models/AuditLog';
import { User } from '../models/User';
import { isPro } from '../middleware/entitlements';
import { createOrder, fetchOrder, paymentsEnabled, PRICES, validSignature, type Order, type Period } from '../services/razorpay';
import { mongoId } from './shared';

const router = Router();

const ownOrder = (order: Order, userId: string) => {
  const price = PRICES[order.notes?.period as Period];
  return order.notes?.userId === userId && !!price && order.amount === price.amount && order.currency === 'INR';
};

// Adds the time a paid order bought. Callers check ownership and that Razorpay says it is paid.
async function grant(order: Order, userId: string, ip?: string): Promise<boolean> {
  const period = order.notes!.period as Period;
  const added = PRICES[period].days * 86400000;
  // One database step, so two payments confirmed at once both add their time. The order id filter means
  // the same payment can never add it twice.
  const result = await User.updateOne(
    { _id: userId, razorpayOrders: { $ne: order.id } },
    [{ $set: {
      plan: 'pro',
      // A pass with no end date was granted by an admin; paying must not shorten it.
      proUntil: { $cond: [{ $and: [{ $eq: ['$plan', 'pro'] }, { $not: ['$proUntil'] }] }, '$$REMOVE', { $add: [{ $max: [new Date(), '$proUntil'] }, added] }] },
      razorpayOrders: { $setUnion: [{ $ifNull: ['$razorpayOrders', []] }, [order.id]] },
      razorpayPending: { $filter: { input: { $ifNull: ['$razorpayPending', []] }, cond: { $ne: ['$$this', order.id] } } },
    } }],
    { updatePipeline: true },
  );
  if (!result.modifiedCount) return !!(await User.exists({ _id: userId }));
  await AuditLog.create({ actorId: userId, action: 'plan.purchased', target: userId, metadata: { orderId: order.id, period, amount: order.amount }, ip });
  return true;
}

// A phone can close or reload the page while paying by UPI, so ask Razorpay about orders not yet applied.
async function catchUp(userId: string, ip?: string) {
  const user = await User.findById(userId).select('razorpayPending razorpayOrders');
  for (const id of user?.razorpayPending ?? []) {
    if (user!.razorpayOrders?.includes(id)) continue;
    const order = await fetchOrder(id).catch(() => null);
    if (order?.status === 'paid' && ownOrder(order, userId)) await grant(order, userId, ip);
  }
}

// What the person's plan is. Looking also applies any payment that was made but not yet confirmed.
router.get('/billing/status', authMiddleware, asyncHandler(async (req, res) => {
  if (paymentsEnabled()) await catchUp(req.user!.id, req.ip);
  const user = await User.findById(req.user!.id).select('plan proUntil proRequestedAt');
  const pro = isPro(user); // read again: catching up may just have switched it on
  res.json({
    plan: pro ? 'pro' : 'free',
    pro,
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
const UNAVAILABLE = { error: 'The payment service did not answer. If money left your account, refresh the Pricing page in a minute.' };

router.post('/billing/checkout', authMiddleware, asyncHandler(async (req, res) => {
  if (!paymentsEnabled()) return res.status(503).json(OFF);
  const parsed = z.object({ period: z.enum(['monthly', 'yearly']) }).strict().safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Choose monthly or yearly.' });
  const order = await createOrder(req.user!.id, parsed.data.period).catch(() => null);
  if (!order) return res.status(502).json(UNAVAILABLE);
  await User.updateOne({ _id: req.user!.id }, { $push: { razorpayPending: { $each: [order.id], $slice: -5 } } });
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
  if (!ownOrder(order, req.user!.id)) return res.status(400).json({ error: 'This payment could not be verified.' });
  if (order.status !== 'paid') return res.status(409).json({ error: 'The payment is still processing. Refresh this page in a minute.' });
  if (!(await grant(order, req.user!.id, req.ip))) return res.status(404).json({ error: 'Not found' });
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
