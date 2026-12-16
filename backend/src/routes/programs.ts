import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { audit } from '../middleware/audit';
import { BorrowerProfile, Program } from '../models/Programs';
import { matchPrograms } from '../services/programs/matching';
import { PROGRAM_SEEDS } from '../services/programs/seed';
import { ID_PARAM_ERROR, httpsUrl, isoDate, mongoId } from './shared';

const router = Router();

const profileSchema = z.object({
  state: z.string().length(2).regex(/^[A-Za-z]{2}$/).transform((s) => s.toUpperCase()).optional(),
  employerType: z.string().trim().max(40).optional(),
  employerName: z.string().trim().max(120).optional(),
  occupation: z.string().trim().max(120).optional(),
  publicServiceJob: z.enum(['yes', 'no', 'unsure']).optional(),
  fullTime: z.boolean().optional(),
  yearsOfService: z.number().min(0).max(60).optional(),
  loanTypes: z.array(z.string().trim().max(40)).max(10).optional(),
}).strict();

const programSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,80}$/),
  name: z.string().trim().min(1).max(200),
  category: z.enum(['federal', 'state', 'employer']),
  description: z.string().trim().min(1).max(2000),
  eligibility: z.object({
    states: z.array(z.string().regex(/^[A-Z]{2}$/)).max(60).default([]),
    employerTypes: z.array(z.string().max(40)).max(20).default([]),
    occupationKeywords: z.array(z.string().max(60)).max(30).default([]),
    requiresPublicServiceJob: z.boolean().default(false),
    loanTypes: z.array(z.string().max(40)).max(10).default([]),
    minYearsService: z.number().min(0).max(60).optional(),
    other: z.array(z.string().max(400)).max(20).default([]),
  }),
  benefit: z.string().trim().min(1).max(1000),
  requirements: z.array(z.string().max(400)).max(20).default([]),
  limitations: z.array(z.string().max(400)).max(20).default([]),
  deadline: z.object({ date: isoDate, note: z.string().max(300) }).optional(),
  applyUrl: httpsUrl.optional(),
  sourceUrl: httpsUrl, // a program with no official source is not published
  lastVerified: isoDate,
  status: z.enum(['active', 'review', 'retired']).default('review'),
}).strict();

const toDoc = (p: z.infer<typeof programSchema>) => ({ ...p, lastVerified: new Date(`${p.lastVerified}T00:00:00Z`), deadline: p.deadline ? { date: new Date(`${p.deadline.date}T00:00:00Z`), note: p.deadline.note } : undefined });

router.get('/programs/profile', authMiddleware, asyncHandler(async (req, res) => {
  const profile = await BorrowerProfile.findOne({ userId: req.user!.id });
  res.json({ profile });
}));

router.put('/programs/profile', authMiddleware, asyncHandler(async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const profile = await BorrowerProfile.findOneAndUpdate({ userId: req.user!.id }, { $set: parsed.data, $setOnInsert: { userId: req.user!.id } }, { upsert: true, new: true, runValidators: true });
  return res.json({ profile });
}));

router.get('/programs/match', authMiddleware, asyncHandler(async (req, res) => {
  const [profile, programs] = await Promise.all([BorrowerProfile.findOne({ userId: req.user!.id }), Program.find({ status: { $ne: 'retired' } })]);
  res.json({ hasProfile: !!profile, matches: matchPrograms(programs, profile?.toObject() ?? {}) });
}));

// ---------- administrators: the only way programs enter or change ----------
const admin = [authMiddleware, requireRole('ADMIN', 'SUPER_ADMIN')];

router.get('/admin/programs', ...admin, asyncHandler(async (_req, res) => res.json({ programs: await Program.find().sort({ name: 1 }) })));

router.post('/admin/programs', ...admin, asyncHandler(async (req, res) => {
  const parsed = programSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  if (await Program.exists({ slug: parsed.data.slug })) return res.status(409).json({ error: 'A program with this slug already exists' });
  const program = await Program.create(toDoc(parsed.data));
  await audit(req, 'program.create', parsed.data.slug);
  return res.status(201).json({ program });
}));

router.put('/admin/programs/:id', ...admin, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  const parsed = programSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const program = await Program.findByIdAndUpdate(req.params.id, { $set: toDoc(parsed.data) }, { new: true, runValidators: true });
  if (!program) return res.status(404).json(ID_PARAM_ERROR);
  await audit(req, 'program.update', parsed.data.slug);
  return res.json({ program });
}));

router.delete('/admin/programs/:id', ...admin, asyncHandler(async (req, res) => {
  if (!mongoId.test(req.params.id)) return res.status(404).json(ID_PARAM_ERROR);
  // Retire rather than delete: saved actions may still point at the program.
  const program = await Program.findByIdAndUpdate(req.params.id, { $set: { status: 'retired' } }, { new: true });
  if (!program) return res.status(404).json(ID_PARAM_ERROR);
  await audit(req, 'program.retire', program.slug);
  return res.json({ program });
}));

// Adds the programs verified in the 2026-12-15 review. Idempotent, and it never overwrites an administrator's later edits.
router.post('/admin/programs/seed', ...admin, asyncHandler(async (req, res) => {
  let added = 0;
  for (const seed of PROGRAM_SEEDS) {
    const result = await Program.updateOne({ slug: seed.slug }, { $setOnInsert: seed }, { upsert: true });
    if (result.upsertedCount) added++;
  }
  await audit(req, 'program.seed', `${added} added`);
  res.json({ added, total: PROGRAM_SEEDS.length });
}));

export const programsRouter = router;
