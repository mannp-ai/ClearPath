import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { requirePro } from '../middleware/entitlements';
import { asyncHandler } from '../middleware/asyncHandler';
import { Scenario } from '../models/Scenario';
import { FederalAnalysis } from '../models/Planning';
import { User } from '../models/User';
import { federalReport, repaymentReport } from '../services/reports/reports';
import { ID_PARAM_ERROR, mongoId } from './shared';

const router = Router();
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : null; };

const pdf = (res: import('express').Response, name: string, body: Buffer) => {
  const file = `${name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'report'}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  return res.send(body);
};

// Reports are built on the server from the signed-in person's own saved data and are a Pro feature.
router.get('/reports/scenarios/:id', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const [scenario, user] = await Promise.all([Scenario.findOne({ _id: req.params.id, userId: req.user!.id }), User.findById(req.user!.id).select('email')]);
  if (!scenario || !user) return res.status(404).json(ID_PARAM_ERROR);
  return pdf(res, `clearpath-${scenario.name}`, repaymentReport(scenario, user.email));
}));

router.get('/reports/federal/:id', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const [analysis, user] = await Promise.all([FederalAnalysis.findOne({ _id: req.params.id, userId: req.user!.id }), User.findById(req.user!.id).select('email')]);
  if (!analysis || !user) return res.status(404).json(ID_PARAM_ERROR);
  return pdf(res, `clearpath-federal-${analysis.name}`, federalReport(analysis, user.email));
}));

// Side-by-side comparison of saved repayment plans, read from the saved results (nothing is recalculated).
router.post('/scenarios/compare', authMiddleware, requirePro, asyncHandler(async (req, res) => {
  const parsed = z.object({ ids: z.array(z.string().regex(mongoId)).min(2).max(4) }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Choose between 2 and 4 saved plans to compare.' });
  const ids = [...new Set(parsed.data.ids)];
  const found = await Scenario.find({ _id: { $in: ids }, userId: req.user!.id });
  if (found.length !== ids.length) return res.status(404).json(ID_PARAM_ERROR);
  const rows = ids.map((id) => {
    const s = found.find((f) => String(f._id) === id)!;
    const results = (s.results ?? {}) as Record<string, Record<string, unknown> | undefined>;
    const pick = results[s.strategy] ?? {};
    const totalDebt = num(results.total_debt);
    return {
      id, name: s.name, strategy: s.strategy, extraPayment: s.extraPayment, savedOn: s.createdAt,
      loans: Array.isArray(s.loanSnapshot) ? s.loanSnapshot.length : 0,
      totalDebt,
      amortizing: pick.is_amortizing !== false,
      payoffMonths: num(pick.payoff_months), debtFreeDate: (pick.estimated_debt_free_date as string | undefined) ?? null,
      totalInterest: num(pick.total_interest_paid), totalRepaid: num(pick.total_amount_repaid),
      interestSavedVsMinimums: num(pick.interest_saved_vs_baseline),
    };
  });
  const sameDebt = rows.every((r) => r.totalDebt === rows[0].totalDebt);
  return res.json({ rows, notice: sameDebt ? null : 'These plans were saved with different loan balances, so the differences are not only the strategy or extra payment.' });
}));

export const reportsRouter = router;
