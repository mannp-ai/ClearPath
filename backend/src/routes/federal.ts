import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { requirePro } from '../middleware/entitlements';
import { FederalAnalysis } from '../models/Planning';
import { compareFederalPlans } from '../services/finance/federalPlans';
import { CURRENT_RULE_VERSION_ID, RULE_VERSIONS, RuleVersion, getRuleVersion } from '../services/rules/federalRules';
import { ID_PARAM_ERROR, loadOwnedLoans, mongoId } from './shared';

const router = Router();
const MAX_SAVED = 100;

const analysisSchema = z.object({
  loans: z
    .array(z.object({ loanId: z.string().regex(mongoId), era: z.enum(['before-2014', '2014-to-2026', 'on-or-after-2026']), parentPlus: z.boolean().optional() }))
    .min(1)
    .max(50)
    .refine((list) => new Set(list.map((l) => l.loanId)).size === list.length, 'Each loan can be listed once'),
  borrower: z.object({
    agi: z.number().min(0).max(10_000_000),
    householdSize: z.number().int().min(1).max(20),
    dependents: z.number().int().min(0).max(20),
    filingStatus: z.enum(['single', 'married-joint', 'married-separate', 'head-of-household']),
    incomeGrowthPct: z.number().min(-10).max(20).optional(),
  }),
});
type AnalysisInput = z.infer<typeof analysisSchema>;

export function ruleSummary(rules: RuleVersion) {
  return {
    id: rules.id,
    label: rules.label,
    effectiveFrom: rules.effectiveFrom,
    lastReviewed: rules.lastReviewed,
    current: rules.id === CURRENT_RULE_VERSION_ID,
    sources: Object.values(rules.sources),
    verification: { rap: rules.rap.verification, tieredStandard: rules.tieredStandard.verification, standard: rules.standardTenYear.verification, ibr: rules.ibr.verification, poverty: rules.poverty.verification, grace: rules.grace.verification },
    unresolved: rules.unresolved,
  };
}

// Loans come from the database for this user only; the request just says which ones and adds what we cannot know.
async function run(userId: string, input: AnalysisInput) {
  const owned = await loadOwnedLoans(userId, input.loans.map((l) => l.loanId));
  if (owned.length !== input.loans.length) return { status: 404 as const, body: ID_PARAM_ERROR };
  if (owned.some((l) => l.type === 'Private')) return { status: 422 as const, body: { error: 'Private loans are not covered by federal repayment plans. Remove them from this comparison.' } };
  if (owned.some((l) => l.currency !== 'USD')) return { status: 422 as const, body: { error: 'Federal repayment plans are calculated in US dollars only.' } };
  const attrs = new Map(input.loans.map((l) => [l.loanId, l]));
  const loans = owned.map((l) => ({ id: String(l._id), name: l.name, balance: l.balance, interest_rate: l.interest_rate, era: attrs.get(String(l._id))!.era, parentPlus: attrs.get(String(l._id))!.parentPlus }));
  const result = compareFederalPlans({ loans, borrower: input.borrower, exclude: ['ibr'] });
  return {
    status: 200 as const,
    body: {
      ...result,
      rules: ruleSummary(getRuleVersion(result.ruleVersionId)!),
      loans: loans.map(({ id, name, balance, interest_rate, era, parentPlus }) => ({ id, name, balance, interest_rate, era, parentPlus: parentPlus ?? false })),
    },
  };
}

router.get('/federal/rules', authMiddleware, (_req, res) => {
  res.json({ current: ruleSummary(getRuleVersion()!), versions: RULE_VERSIONS.map((v) => ({ id: v.id, label: v.label, effectiveFrom: v.effectiveFrom })) });
});

router.post('/federal/compare', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = analysisSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const outcome = await run(req.user!.id, parsed.data);
  return res.status(outcome.status).json(outcome.body);
}));

router.post('/federal/analyses', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  const parsed = analysisSchema.extend({ name: z.string().trim().min(1).max(100) }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (await FederalAnalysis.countDocuments({ userId: req.user!.id }) >= MAX_SAVED) return res.status(409).json({ error: `You can save at most ${MAX_SAVED} analyses` });
  const outcome = await run(req.user!.id, parsed.data);
  if (outcome.status !== 200) return res.status(outcome.status).json(outcome.body);
  const { name, ...inputs } = parsed.data;
  const body = outcome.body as { ruleVersionId: string; loans: unknown };
  const saved = await FederalAnalysis.create({ userId: req.user!.id, name, ruleVersionId: body.ruleVersionId, inputs: { ...inputs, loanSnapshot: body.loans }, results: outcome.body });
  return res.status(201).json({ analysis: saved });
}));

router.get('/federal/analyses', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  const rows = await FederalAnalysis.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(MAX_SAVED).select('name ruleVersionId createdAt');
  return res.json({ analyses: rows.map((r) => ({ _id: r._id, name: r.name, ruleVersionId: r.ruleVersionId, createdAt: r.createdAt, usesCurrentRules: r.ruleVersionId === CURRENT_RULE_VERSION_ID })) });
}));

router.get('/federal/analyses/:id', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const row = await FederalAnalysis.findOne({ _id: req.params.id, userId: req.user!.id });
  if (!row) return res.status(404).json(ID_PARAM_ERROR);
  return res.json({ analysis: row, usesCurrentRules: row.ruleVersionId === CURRENT_RULE_VERSION_ID });
}));

router.delete('/federal/analyses/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const removed = await FederalAnalysis.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  return removed ? res.json({ ok: true }) : res.status(404).json(ID_PARAM_ERROR);
}));

export const federalRouter = router;
