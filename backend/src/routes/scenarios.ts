import { Router } from 'express';
import { Types } from 'mongoose';
import { z } from 'zod';
import { Scenario } from '../models/Scenario';
import { authMiddleware } from '../middleware/auth';
import { requirePro } from '../middleware/entitlements';
import { asyncHandler } from '../middleware/asyncHandler';
import { isIsoCurrency } from '../utils/currency';

const router = Router();

const MAX_RESULTS = 450_000;

const schema = z.object({
  name: z.string().min(1).max(100),
  strategy: z.enum(['baseline', 'avalanche', 'snowball']),
  extraPayment: z.number().min(0).max(100000).optional(),
  loanSnapshot: z.array(z.object({
    name: z.string().min(1).max(100),
    type: z.enum(['Federal', 'Private', 'Unknown']),
    currency: z.string().refine(isIsoCurrency, 'Unsupported currency').optional(),
    balance: z.number().positive().max(10000000),
    interest_rate: z.number().min(0).max(100),
    minimum_payment: z.number().positive().max(1000000),
  })).max(50).optional(),
  // The largest real result (50 loans over 600 months) is about 375,000 characters.
  results: z.record(z.string(), z.unknown()).refine((r) => JSON.stringify(r).length <= MAX_RESULTS, 'These results are too large to save').optional(),
});
const updateSchema = schema.partial().refine((value) => Object.keys(value).length > 0);
const mongoId = /^[a-f\d]{24}$/i;
// Each saved plan can be up to the 1 MB body limit, so the count has to be bounded.
const MAX_SAVED = 50;
// Room for dozens of ordinary plans, without one account filling the database.
const MAX_ACCOUNT_BYTES = 5_000_000;
const FULL = { error: 'Your saved plans are using all their space. Delete one first.' };

async function overBudget(userId: string, adding: unknown) {
  const [used] = await Scenario.aggregate<{ bytes: number }>([{ $match: { userId: new Types.ObjectId(userId) } }, { $group: { _id: null, bytes: { $sum: { $bsonSize: '$$ROOT' } } } }]);
  return (used?.bytes ?? 0) + JSON.stringify(adding).length > MAX_ACCOUNT_BYTES;
}

router.get('/scenarios', authMiddleware, asyncHandler(async (req, res) => {
  const scenarios = await Scenario.find({ userId: req.user!.id }).sort({ createdAt: -1 });
  return res.json({ scenarios });
}));

router.get('/scenarios/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const scenario = await Scenario.findOne({ _id: req.params.id, userId: req.user!.id });
  if (!scenario) return res.status(404).json({ error: 'Not found' });
  return res.json({ scenario });
}));

// Saving a new plan is Pro. Plans people already saved stay readable and deletable.
router.post('/scenarios', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (await Scenario.countDocuments({ userId: req.user!.id }) >= MAX_SAVED) return res.status(409).json({ error: `You can save at most ${MAX_SAVED} plans. Delete one first.` });
  if (await overBudget(req.user!.id, parsed.data)) return res.status(409).json(FULL);
  const scenario = await Scenario.create({ ...parsed.data, userId: req.user!.id });
  return res.status(201).json({ scenario });
}));

router.put('/scenarios/:id', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (parsed.data.results && await overBudget(req.user!.id, parsed.data)) return res.status(409).json(FULL);
  const scenario = await Scenario.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.id },
    parsed.data,
    { new: true },
  );
  if (!scenario) return res.status(404).json({ error: 'Not found' });
  return res.json({ scenario });
}));

router.delete('/scenarios/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const scenario = await Scenario.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  if (!scenario) return res.status(404).json({ error: 'Not found' });
  return res.json({ ok: true });
}));

export const scenarioRouter = router;
