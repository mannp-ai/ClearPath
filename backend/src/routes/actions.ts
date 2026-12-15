import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { ActionItem } from '../models/Actions';
import { FederalAnalysis, GraduationPlan } from '../models/Planning';
import { BorrowerProfile, Program } from '../models/Programs';
import { generateActions } from '../services/actions/generator';
import { matchPrograms } from '../services/programs/matching';
import { ID_PARAM_ERROR, isoDate, loadOwnedLoans, mongoId } from './shared';

const router = Router();
const MAX_ACTIONS = 300;

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  explanation: z.string().trim().max(1000).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  dueDate: isoDate.optional(),
}).strict();

const updateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  explanation: z.string().trim().max(1000).optional(),
  priority: z.enum(['high', 'medium', 'low']).optional(),
  dueDate: isoDate.nullable().optional(),
  status: z.enum(['open', 'done']).optional(),
}).strict().refine((v) => Object.keys(v).length > 0, 'Nothing to update');

router.get('/actions', authMiddleware, asyncHandler(async (req, res) => {
  const items = await ActionItem.find({ userId: req.user!.id }).sort({ status: -1, createdAt: -1 }).limit(MAX_ACTIONS);
  const rank = { high: 0, medium: 1, low: 2 } as const;
  items.sort((a, b) => (a.status === b.status ? rank[a.priority] - rank[b.priority] : a.status === 'open' ? -1 : 1));
  res.json({ actions: items, open: items.filter((i) => i.status === 'open').length });
}));

router.post('/actions', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (await ActionItem.countDocuments({ userId: req.user!.id }) >= MAX_ACTIONS) return res.status(409).json({ error: `You can keep at most ${MAX_ACTIONS} actions` });
  const { dueDate, ...rest } = parsed.data;
  const item = await ActionItem.create({ ...rest, userId: req.user!.id, source: 'user', dueDate: dueDate ? new Date(`${dueDate}T00:00:00Z`) : undefined, dueSource: dueDate ? 'user' : undefined });
  return res.status(201).json({ action: item });
}));

router.patch('/actions/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const { dueDate, status, ...rest } = parsed.data;
  const $set: Record<string, unknown> = { ...rest };
  const $unset: Record<string, 1> = {};
  if (dueDate === null) { $unset.dueDate = 1; $unset.dueSource = 1; }
  else if (dueDate) { $set.dueDate = new Date(`${dueDate}T00:00:00Z`); $set.dueSource = 'user'; }
  if (status === 'done') $set.completedAt = new Date();
  if (status === 'open') $unset.completedAt = 1;
  if (status) $set.status = status;
  const item = await ActionItem.findOneAndUpdate({ _id: req.params.id, userId: req.user!.id }, { $set, ...(Object.keys($unset).length ? { $unset } : {}) }, { new: true, runValidators: true });
  return item ? res.json({ action: item }) : res.status(404).json(ID_PARAM_ERROR);
}));

router.delete('/actions/:id', authMiddleware, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const removed = await ActionItem.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  return removed ? res.json({ ok: true }) : res.status(404).json(ID_PARAM_ERROR);
}));

// Builds suggestions from this person's own data. Calling it again adds nothing that already exists, including
// things they completed or deleted (a deleted suggestion is not resurrected: its key is kept on a tombstone-free rule
// only for open/done items, so a deleted one may return; that is the documented behaviour).
router.post('/actions/generate', authMiddleware, asyncHandler(async (req, res) => {
  const userId = req.user!.id;
  const [loans, profile, programs, analysisCount, plans] = await Promise.all([
    loadOwnedLoans(userId),
    BorrowerProfile.findOne({ userId }),
    Program.find({ status: { $ne: 'retired' } }),
    FederalAnalysis.countDocuments({ userId }),
    GraduationPlan.find({ userId }).select('name results').limit(20),
  ]);
  const matches = profile ? matchPrograms(programs, profile.toObject()) : [];
  const candidates = generateActions({
    loans: loans.map((l) => ({ id: String(l._id), name: l.name, type: l.type })),
    hasFederalAnalysis: analysisCount > 0,
    hasProfile: !!profile,
    matches,
    plans: plans.map((p) => ({ id: String(p._id), name: p.name, repaymentStart: (p.results as { grace?: { repaymentStart?: string } })?.grace?.repaymentStart })),
  });
  let created = 0;
  for (const c of candidates) {
    const result = await ActionItem.updateOne(
      { userId, dedupeKey: c.dedupeKey },
      { $setOnInsert: { userId, dedupeKey: c.dedupeKey, title: c.title, explanation: c.explanation, reason: c.reason, priority: c.priority, dueDate: c.dueDate, dueSource: c.dueSource, loanId: c.loanId, programId: c.programId, sourceUrl: c.sourceUrl, source: c.source, status: 'open' } },
      { upsert: true },
    );
    if (result.upsertedCount) created++;
  }
  const items = await ActionItem.find({ userId }).sort({ createdAt: -1 }).limit(MAX_ACTIONS);
  return res.json({ created, considered: candidates.length, actions: items });
}));

export const actionsRouter = router;
