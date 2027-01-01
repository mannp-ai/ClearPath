import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { GraduationPlan } from '../models/Planning';
import { planGraduation } from '../services/finance/gracePeriod';
import { CURRENT_RULE_VERSION_ID } from '../services/rules/federalRules';
import { ID_PARAM_ERROR, isoDate, mongoId } from './shared';
import { ruleSummary } from './federal';
import { getRuleVersion } from '../services/rules/federalRules';

const router = Router();
const MAX_SAVED = 50;

const loan = z.object({
  name: z.string().trim().min(1).max(100),
  principal: z.number().positive().max(100_000_000), // rupee loans run to crores
  rate: z.number().min(0).max(100),
  subsidized: z.boolean(),
  disbursedOn: isoDate,
  parentPlus: z.boolean().optional(),
});

const plannerSchema = z.object({
  graduationDate: isoDate.refine((v) => v >= '2000-01-01' && v <= '2100-12-31', 'Choose a graduation date between 2000 and 2100'),
  graceMonths: z.number().int().min(0).max(24).optional(),
  loans: z.array(loan).max(20),
  futureBorrowing: z.array(loan).max(20),
  moratoria: z.array(z.object({ kind: z.enum(['deferment', 'forbearance']), start: isoDate, end: isoDate }).refine((m) => m.end >= m.start, 'End must be after start')).max(10).optional(),
  salary: z.object({ startingAnnual: z.number().min(0).max(10_000_000), growthPct: z.number().min(-10).max(20).optional() }),
  monthlyExpenses: z.number().min(0).max(1_000_000).optional(),
  household: z.object({ householdSize: z.number().int().min(1).max(20), dependents: z.number().int().min(0).max(20), filingStatus: z.enum(['single', 'married-joint', 'married-separate', 'head-of-household']) }),
}).refine((v) => v.loans.length + v.futureBorrowing.length > 0, 'Add at least one current or expected loan');

function compute(input: z.infer<typeof plannerSchema>) {
  const tag = (list: z.infer<typeof loan>[], prefix: string) => list.map((l, i) => ({ ...l, id: `${prefix}${i}` }));
  const result = planGraduation({ ...input, loans: tag(input.loans, 'c'), futureBorrowing: tag(input.futureBorrowing, 'f') });
  return { ...result, rules: ruleSummary(getRuleVersion(result.ruleVersionId)!) };
}

router.post('/planner/graduation', authMiddleware, (req, res) => {
  const parsed = plannerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  return res.json(compute(parsed.data));
});

router.post('/planner/plans', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(1).max(100) }).and(plannerSchema).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (await GraduationPlan.countDocuments({ userId: req.user!.id }) >= MAX_SAVED) return res.status(409).json({ error: `You can save at most ${MAX_SAVED} plans` });
  const { name, ...inputs } = parsed.data as z.infer<typeof plannerSchema> & { name: string };
  const results = compute(inputs);
  const saved = await GraduationPlan.create({ userId: req.user!.id, name, ruleVersionId: results.ruleVersionId, inputs, results });
  return res.status(201).json({ plan: saved });
}));

router.get('/planner/plans', authMiddleware, asyncHandler(async (req, res) => {
  const rows = await GraduationPlan.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(MAX_SAVED);
  return res.json({ plans: rows.map((r) => ({ _id: r._id, name: r.name, ruleVersionId: r.ruleVersionId, createdAt: r.createdAt, usesCurrentRules: r.ruleVersionId === CURRENT_RULE_VERSION_ID, results: r.results, inputs: r.inputs })) });
}));

router.get('/planner/plans/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const row = await GraduationPlan.findOne({ _id: req.params.id, userId: req.user!.id });
  return row ? res.json({ plan: row, usesCurrentRules: row.ruleVersionId === CURRENT_RULE_VERSION_ID }) : res.status(404).json(ID_PARAM_ERROR);
}));

router.delete('/planner/plans/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const removed = await GraduationPlan.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  return removed ? res.json({ ok: true }) : res.status(404).json(ID_PARAM_ERROR);
}));

export const plannerRouter = router;
