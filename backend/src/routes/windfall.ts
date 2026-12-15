import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { WindfallScenario } from '../models/Planning';
import { compareWindfall } from '../services/finance/windfall';
import { mixedCurrencies, MIXED_CURRENCY_ERROR } from '../utils/currency';
import { ID_PARAM_ERROR, loadOwnedLoans, mongoId } from './shared';

const router = Router();
const MAX_SAVED = 100;

const windfallSchema = z.object({
  amount: z.number().positive().max(10_000_000),
  receivedInMonths: z.number().int().min(0).max(120),
  recurring: z.object({ monthlyIncrease: z.number().min(0).max(100_000) }).optional(),
  custom: z.record(z.string().regex(mongoId), z.number().min(0).max(10_000_000)).optional(),
  loanIds: z.array(z.string().regex(mongoId)).min(1).max(50).optional(),
});

// The loans are read from the database for this user; the client only chooses which ones and the amount.
async function run(userId: string, input: z.infer<typeof windfallSchema>) {
  const owned = await loadOwnedLoans(userId, input.loanIds);
  if (input.loanIds && owned.length !== new Set(input.loanIds).size) return { status: 404 as const, body: ID_PARAM_ERROR };
  if (!owned.length) return { status: 422 as const, body: { error: 'Add at least one loan first.' } };
  if (mixedCurrencies(owned)) return { status: 422 as const, body: { error: MIXED_CURRENCY_ERROR } };
  const ids = new Set(owned.map((l) => String(l._id)));
  if (input.custom && Object.keys(input.custom).some((id) => !ids.has(id))) return { status: 422 as const, body: { error: 'The split names a loan that is not in this comparison.' } };
  const loans = owned.map((l) => ({ id: String(l._id), name: l.name, balance: l.balance, interest_rate: l.interest_rate, minimum_payment: l.minimum_payment }));
  const result = compareWindfall({ loans, amount: input.amount, receivedInMonths: input.receivedInMonths, recurring: input.recurring, custom: input.custom });
  return { status: 200 as const, body: { ...result, currency: owned[0].currency, loans } };
}

router.post('/windfall/compare', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = windfallSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const outcome = await run(req.user!.id, parsed.data);
  return res.status(outcome.status).json(outcome.body);
}));

router.post('/windfall/scenarios', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = windfallSchema.extend({ name: z.string().trim().min(1).max(100) }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (await WindfallScenario.countDocuments({ userId: req.user!.id }) >= MAX_SAVED) return res.status(409).json({ error: `You can save at most ${MAX_SAVED} scenarios` });
  const outcome = await run(req.user!.id, parsed.data);
  if (outcome.status !== 200) return res.status(outcome.status).json(outcome.body);
  const { name, ...inputs } = parsed.data;
  const saved = await WindfallScenario.create({ userId: req.user!.id, name, inputs, results: outcome.body });
  return res.status(201).json({ scenario: saved });
}));

router.get('/windfall/scenarios', authMiddleware, asyncHandler(async (req, res) => {
  const rows = await WindfallScenario.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(MAX_SAVED);
  return res.json({ scenarios: rows });
}));

router.delete('/windfall/scenarios/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const removed = await WindfallScenario.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  return removed ? res.json({ ok: true }) : res.status(404).json(ID_PARAM_ERROR);
}));

export const windfallRouter = router;
