import crypto from 'crypto';
import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { z } from 'zod';
import { authMiddleware, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { emailLimiter } from '../middleware/emailLimiter';
import { AuditLog } from '../models/AuditLog';
import { sendEnquiryAlert } from '../services/mailer';
import { Application, CONTENT_TYPES, Content, Enquiry, Media, type ContentType } from '../models/Cms';
import type { Role } from '../models/User';
import { RETIRED_SLUGS, STARTER_LESSONS } from '../services/learn/starter';
import { ID_PARAM_ERROR, httpsUrl, mongoId } from './shared';

const router = Router();

const CONTENT: Role[] = ['CONTENT_ADMIN', 'ADMIN', 'SUPER_ADMIN'];
const HR: Role[] = ['HR_ADMIN', 'SUPER_ADMIN']; // applications hold personal data, so fewer people see them
const SUPPORT: Role[] = ['SUPPORT_ADMIN', 'ADMIN', 'SUPER_ADMIN'];
const STAFF: Role[] = ['CONTENT_ADMIN', 'HR_ADMIN', 'SUPPORT_ADMIN', 'ADMIN', 'SUPER_ADMIN'];
const may = (role: Role, type: ContentType) => (type === 'job' ? [...HR, 'ADMIN'] : CONTENT).includes(role);

const audit = (req: Request, action: string, target: string, metadata?: object) =>
  AuditLog.create({ actorId: req.user!.id, action: `cms.${action}`, target, metadata, ip: req.ip });
const invalid = (res: Response, error: z.ZodError) => res.status(422).json({ error: error.issues[0] ? `${error.issues[0].path.join('.') || 'form'}: ${error.issues[0].message}` : 'Validation failed' });
const limit = (max: number) => (process.env.NODE_ENV === 'test' ? [] : [rateLimit({ windowMs: 60 * 60 * 1000, max, standardHeaders: true, legacyHeaders: false })]);

// ---------- files
const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db!, { bucketName: 'cmsfiles' });
const SIGNATURES: Record<string, (b: Buffer) => boolean> = {
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/webp': (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  'application/pdf': (b) => b.toString('latin1', 0, 5) === '%PDF-',
};
const fileSchema = z.object({ filename: z.string().trim().min(1).max(120), data: z.string().max(4_100_000) });

// The type is decided from the file's own first bytes, never from what the browser claims.
async function store(file: z.infer<typeof fileSchema>, purpose: 'media' | 'resume', allowed: string[], maxBytes: number, userId?: string) {
  const bytes = Buffer.from(file.data, 'base64');
  const mime = allowed.find((m) => SIGNATURES[m](bytes));
  if (!mime || bytes.length > maxBytes) return null;
  const filename = file.filename.replace(/[^A-Za-z0-9._ -]+/g, '_');
  const upload = bucket().openUploadStream(filename);
  await new Promise<void>((resolve, reject) => upload.on('finish', () => resolve()).on('error', reject).end(bytes));
  return Media.create({ key: crypto.randomBytes(18).toString('hex'), filename, mime, size: bytes.length, purpose, fileId: upload.id, uploadedBy: userId });
}

function send(res: Response, media: { fileId: mongoose.Types.ObjectId; mime: string; filename: string; size: number }, cache: string) {
  const safeName = media.filename.replace(/["\r\n\\]+/g, '_');
  res.setHeader('Content-Type', media.mime);
  res.setHeader('Content-Length', media.size);
  res.setHeader('Cache-Control', cache);
  res.setHeader('Content-Disposition', `${media.mime.startsWith('image/') ? 'inline' : 'attachment'}; filename="${safeName}"`);
  bucket().openDownloadStream(media.fileId).on('error', () => res.destroy()).pipe(res);
}

async function removeFile(media: { _id: unknown; fileId: mongoose.Types.ObjectId }) {
  await bucket().delete(media.fileId).catch(() => {});
  await Media.deleteOne({ _id: media._id });
}

// Public forms: limited per address, and capped so they cannot fill the database.
// shortcut: no CAPTCHA (needs a third-party key) and no virus scanner; add both if the forms attract abuse.
const formLimiter = emailLimiter(60 * 60 * 1000, 3, { skipFailedRequests: true });
const MAX_APPLICATIONS = 100; // at 2 MB a resume, 200 MB
const MAX_NEW_ENQUIRIES = 1000;
const FULL = { error: 'This form is not accepting messages right now. Please try again later.' };
// Cheap screen for PDFs that run scripts or carry files. It reads plain bytes only, so it is not a virus scan.
export const activePdf = (bytes: Buffer) => /\/(JavaScript|JS|Launch|EmbeddedFile)\b/.test(bytes.toString('latin1'));

// ---------- public: published content only
const PUBLIC_FIELDS = 'type slug title summary body category image url location employmentType authorName rating order stage minutes takeaways related tool sources reviewedAt publishedAt updatedAt seoTitle seoDescription';
const typeSchema = z.enum(CONTENT_TYPES);
// The old lessons step aside only when all the new ones are live, so Learn is never left half empty.
const retiredLessons = async () => (await Content.countDocuments({ type: 'lesson', status: 'published', slug: { $in: STARTER_LESSONS.map((l) => l.slug) } })) === STARTER_LESSONS.length ? RETIRED_SLUGS : [];

router.get('/cms/public/content', asyncHandler(async (req, res) => {
  const type = typeSchema.safeParse(req.query.type);
  if (!type.success) return res.status(422).json({ error: 'Unknown content type' });
  const filter: Record<string, unknown> = { type: type.data, status: 'published' };
  if (typeof req.query.category === 'string' && req.query.category) filter.category = req.query.category;
  if (type.data === 'lesson') filter.slug = { $nin: await retiredLessons() };
  const items = await Content.find(filter).select(PUBLIC_FIELDS).sort({ order: 1, publishedAt: -1 }).limit(200);
  return res.json({ items });
}));

router.get('/cms/public/content/:type/:slug', asyncHandler(async (req, res) => {
  const type = typeSchema.safeParse(req.params.type);
  const hidden = type.data === 'lesson' && (await retiredLessons()).includes(req.params.slug);
  const item = type.success && !hidden ? await Content.findOne({ type: type.data, slug: req.params.slug, status: 'published' }).select(PUBLIC_FIELDS) : null;
  return item ? res.json({ item }) : res.status(404).json(ID_PARAM_ERROR);
}));

router.get('/cms/public/media/:key', asyncHandler(async (req, res) => {
  const media = await Media.findOne({ key: String(req.params.key), purpose: 'media' });
  return media ? send(res, media, 'public, max-age=3600') : res.status(404).json(ID_PARAM_ERROR);
}));

const person = {
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email().max(200),
  website: z.string().max(200).optional(), // honeypot: people never see this field
};

router.post('/cms/public/contact', ...limit(5), formLimiter, asyncHandler(async (req, res) => {
  const parsed = z.object({ ...person, subject: z.string().trim().min(2).max(150), message: z.string().trim().min(10).max(3000) }).safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const { website, ...enquiry } = parsed.data;
  if (!website) {
    if (await Enquiry.countDocuments({ status: 'new' }) >= MAX_NEW_ENQUIRIES) return res.status(503).json(FULL);
    await Enquiry.create(enquiry);
    sendEnquiryAlert(enquiry).catch(() => {}); // the message is saved either way
  }
  return res.status(201).json({ received: true });
}));

const MAX_DRAFT_REVIEWS = 500;
const slugPart = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'review';

router.post('/cms/public/review', ...limit(5), formLimiter, asyncHandler(async (req, res) => {
  const parsed = z.object({
    ...person,
    title: z.string().trim().min(2).max(200),
    rating: z.coerce.number().int().min(1).max(5),
    message: z.string().trim().min(10).max(3000),
    consent: z.literal(true, { message: 'Permission is required to submit a review.' }),
  }).safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const { website, name, title, rating, message, consent } = parsed.data;
  if (!website) {
    if (await Content.countDocuments({ type: 'testimonial', status: 'draft' }) >= MAX_DRAFT_REVIEWS) return res.status(503).json(FULL);
    const slug = `${slugPart(title)}-${crypto.randomBytes(3).toString('hex')}`;
    await Content.create({ type: 'testimonial', slug, title, body: message, authorName: name, rating, consent, status: 'draft' });
  }
  return res.status(201).json({ received: true });
}));

router.post('/cms/uploads/application', ...limit(5), formLimiter, asyncHandler(async (req, res) => {
  const parsed = z.object({ ...person, jobSlug: z.string().max(100), message: z.string().trim().max(3000).default(''), resume: fileSchema }).safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const { website, jobSlug, resume, ...applicant } = parsed.data;
  if (website) return res.status(201).json({ received: true });
  const job = await Content.findOne({ type: 'job', slug: jobSlug, status: 'published' });
  if (!job) return res.status(404).json({ error: 'This role is no longer open.' });
  if (await Application.countDocuments() >= MAX_APPLICATIONS) return res.status(503).json(FULL);
  if (activePdf(Buffer.from(resume.data, 'base64'))) return res.status(422).json({ error: 'This PDF contains scripts or attached files. Save it as a plain PDF and try again.' });
  const media = await store(resume, 'resume', ['application/pdf'], 2_000_000);
  if (!media) return res.status(422).json({ error: 'Attach your resume as a PDF of 2 MB or less.' });
  await Application.create({ ...applicant, jobId: job._id, jobTitle: job.title, resume: media._id });
  return res.status(201).json({ received: true });
}));

// ---------- admin
const admin = (roles: Role[]) => [authMiddleware, requireRole(...roles)];
const text = (max: number) => z.string().trim().max(max).default('');
const contentSchema = z.object({
  type: typeSchema,
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().toLowerCase().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens'),
  summary: text(500), body: text(50_000), category: text(60), image: text(64),
  url: httpsUrl.or(z.literal('')).default(''),
  location: text(100), employmentType: text(60), authorName: text(100),
  rating: z.number().int().min(0).max(5).default(0),
  consent: z.boolean().default(false), verified: z.boolean().default(false),
  order: z.number().int().min(0).max(9999).default(0),
  status: z.enum(['draft', 'published']).default('draft'),
  stage: z.number().int().min(0).max(5).default(0),
  minutes: z.number().int().min(0).max(120).default(0),
  takeaways: text(2000), related: text(500), tool: text(30), sources: text(3000),
  reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal('')).default(''),
  seoTitle: text(70), seoDescription: text(170),
}).strict();

// Nothing goes public without the confirmation that makes it genuine.
const publishBlocker = (c: z.infer<typeof contentSchema>) => {
  if (c.status !== 'published') return null;
  if (c.type === 'testimonial' && !(c.consent && c.authorName)) return 'A testimonial needs the person’s name and their permission before it can be published.';
  if (c.type === 'partner' && !c.verified) return 'Confirm the partnership is verified before publishing it.';
  // Learning content is policy-sensitive: a person has to check it against its sources first.
  if (c.type === 'lesson' && !(c.verified && c.reviewedAt && /https:\/\//.test(c.sources))) return 'Before publishing a lesson, add its sources and a review date, and confirm the facts were checked.';
  return null;
};

router.get('/cms/admin/summary', ...admin(STAFF), asyncHandler(async (req, res) => {
  const role = req.user!.role;
  const grouped = await Content.aggregate<{ _id: { type: ContentType; status: string }; count: number }>([{ $group: { _id: { type: '$type', status: '$status' }, count: { $sum: 1 } } }]);
  const missingLessons = may(role, 'lesson') ? STARTER_LESSONS.length - await Content.countDocuments({ type: 'lesson', slug: { $in: STARTER_LESSONS.map((l) => l.slug) } }) : 0;
  return res.json({
    role, missingLessons,
    can: { types: CONTENT_TYPES.filter((t) => may(role, t)), media: CONTENT.includes(role), enquiries: SUPPORT.includes(role), applications: HR.includes(role), activity: ['ADMIN', 'SUPER_ADMIN'].includes(role) },
    content: grouped.filter((g) => may(role, g._id.type)).map((g) => ({ type: g._id.type, status: g._id.status, count: g.count })),
    newEnquiries: SUPPORT.includes(role) ? await Enquiry.countDocuments({ status: 'new' }) : null,
    newApplications: HR.includes(role) ? await Application.countDocuments({ status: 'new' }) : null,
  });
}));

router.get('/cms/admin/content', ...admin(STAFF), asyncHandler(async (req, res) => {
  const type = typeSchema.safeParse(req.query.type);
  if (!type.success) return res.status(422).json({ error: 'Unknown content type' });
  if (!may(req.user!.role, type.data)) return res.status(403).json({ error: 'Forbidden' });
  return res.json({ items: await Content.find({ type: type.data }).sort({ order: 1, updatedAt: -1 }).limit(500) });
}));

async function save(req: Request, res: Response, id?: string) {
  const parsed = contentSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const data = parsed.data;
  if (!may(req.user!.role, data.type)) return res.status(403).json({ error: 'Forbidden' });
  const blocker = publishBlocker(data);
  if (blocker) return res.status(422).json({ error: blocker });
  const before = id ? await Content.findById(id) : null;
  if (id && (!before || before.type !== data.type)) return res.status(404).json(ID_PARAM_ERROR);
  if (await Content.exists({ type: data.type, slug: data.slug, ...(id ? { _id: { $ne: id } } : {}) })) return res.status(409).json({ error: 'That web address is already used.' });
  const values = { ...data, updatedBy: req.user!.id, ...(data.status === 'published' && before?.status !== 'published' ? { publishedAt: new Date() } : {}) };
  const item = id ? await Content.findByIdAndUpdate(id, { $set: values }, { new: true }) : await Content.create(values);
  const action = data.status === 'published' && before?.status !== 'published' ? 'publish' : before?.status === 'published' && data.status === 'draft' ? 'unpublish' : id ? 'update' : 'create';
  await audit(req, action, `${data.type}/${data.slug}`, { id: String(item!._id) });
  return res.status(id ? 200 : 201).json({ item });
}

router.post('/cms/admin/content', ...admin(STAFF), asyncHandler(async (req, res) => save(req, res)));
router.put('/cms/admin/content/:id', ...admin(STAFF), asyncHandler(async (req, res) => (mongoId.test(req.params.id) ? save(req, res, req.params.id) : res.status(404).json(ID_PARAM_ERROR))));
router.delete('/cms/admin/content/:id', ...admin(STAFF), asyncHandler(async (req, res) => {
  const item = mongoId.test(req.params.id) ? await Content.findById(req.params.id) : null;
  if (!item) return res.status(404).json(ID_PARAM_ERROR);
  if (!may(req.user!.role, item.type as ContentType)) return res.status(403).json({ error: 'Forbidden' });
  await item.deleteOne();
  await audit(req, 'delete', `${item.type}/${item.slug}`);
  return res.status(204).end();
}));

// Starter lessons arrive as unreviewed drafts; existing lessons are never overwritten.
router.post('/cms/admin/learn/starter', ...admin(CONTENT), asyncHandler(async (req, res) => {
  const have = new Set((await Content.find({ type: 'lesson' }).select('slug')).map((c) => c.slug));
  const fresh = STARTER_LESSONS.filter((l) => !have.has(l.slug));
  await Content.insertMany(fresh.map((l) => ({ ...l, type: 'lesson', status: 'draft', updatedBy: req.user!.id })));
  await audit(req, 'starter-lessons', `${fresh.length} drafts`);
  return res.status(201).json({ added: fresh.length });
}));

router.get('/cms/admin/media', ...admin(CONTENT), asyncHandler(async (_req, res) => {
  return res.json({ items: await Media.find({ purpose: 'media' }).sort({ createdAt: -1 }).limit(200) });
}));
router.post('/cms/uploads/media', ...admin(CONTENT), asyncHandler(async (req, res) => {
  const parsed = fileSchema.safeParse(req.body);
  if (!parsed.success) return invalid(res, parsed.error);
  const media = await store(parsed.data, 'media', Object.keys(SIGNATURES), 3_000_000, req.user!.id);
  if (!media) return res.status(422).json({ error: 'Upload a PNG, JPEG, WebP or PDF of 3 MB or less.' });
  await audit(req, 'upload', media.filename);
  return res.status(201).json({ item: media });
}));
router.delete('/cms/admin/media/:id', ...admin(CONTENT), asyncHandler(async (req, res) => {
  const media = mongoId.test(req.params.id) ? await Media.findOne({ _id: req.params.id, purpose: 'media' }) : null;
  if (!media) return res.status(404).json(ID_PARAM_ERROR);
  if (await Content.exists({ image: media.key })) return res.status(409).json({ error: 'This file is used by some content. Remove it there first.' });
  await removeFile(media);
  await audit(req, 'delete-file', media.filename);
  return res.status(204).end();
}));

router.get('/cms/admin/enquiries', ...admin(SUPPORT), asyncHandler(async (_req, res) => res.json({ items: await Enquiry.find().sort({ createdAt: -1 }).limit(200) })));
router.patch('/cms/admin/enquiries/:id', ...admin(SUPPORT), asyncHandler(async (req, res) => {
  const status = z.enum(['new', 'read', 'closed']).safeParse(req.body?.status);
  if (!status.success) return res.status(422).json({ error: 'Invalid status' });
  const item = mongoId.test(req.params.id) ? await Enquiry.findByIdAndUpdate(req.params.id, { $set: { status: status.data } }, { new: true }) : null;
  if (!item) return res.status(404).json(ID_PARAM_ERROR);
  await audit(req, 'enquiry-status', req.params.id, { status: status.data });
  return res.json({ item });
}));
router.delete('/cms/admin/enquiries/:id', ...admin(SUPPORT), asyncHandler(async (req, res) => {
  const item = mongoId.test(req.params.id) ? await Enquiry.findByIdAndDelete(req.params.id) : null;
  if (!item) return res.status(404).json(ID_PARAM_ERROR);
  await audit(req, 'enquiry-delete', req.params.id);
  return res.status(204).end();
}));

router.get('/cms/admin/applications', ...admin(HR), asyncHandler(async (_req, res) => res.json({ items: await Application.find().sort({ createdAt: -1 }).limit(200) })));
router.patch('/cms/admin/applications/:id', ...admin(HR), asyncHandler(async (req, res) => {
  const status = z.enum(['new', 'reviewing', 'closed']).safeParse(req.body?.status);
  if (!status.success) return res.status(422).json({ error: 'Invalid status' });
  const item = mongoId.test(req.params.id) ? await Application.findByIdAndUpdate(req.params.id, { $set: { status: status.data } }, { new: true }) : null;
  if (!item) return res.status(404).json(ID_PARAM_ERROR);
  await audit(req, 'application-status', req.params.id, { status: status.data });
  return res.json({ item });
}));
router.get('/cms/admin/applications/:id/resume', ...admin(HR), asyncHandler(async (req, res) => {
  const application = mongoId.test(req.params.id) ? await Application.findById(req.params.id) : null;
  const media = application ? await Media.findById(application.resume) : null;
  if (!media) return res.status(404).json(ID_PARAM_ERROR);
  await audit(req, 'resume-download', req.params.id);
  return send(res, media, 'private, no-store');
}));
router.delete('/cms/admin/applications/:id', ...admin(HR), asyncHandler(async (req, res) => {
  const item = mongoId.test(req.params.id) ? await Application.findByIdAndDelete(req.params.id) : null;
  if (!item) return res.status(404).json(ID_PARAM_ERROR);
  const media = await Media.findById(item.resume);
  if (media) await removeFile(media);
  await audit(req, 'application-delete', req.params.id);
  return res.status(204).end();
}));

router.get('/cms/admin/activity', ...admin(['ADMIN', 'SUPER_ADMIN']), asyncHandler(async (_req, res) => {
  const items = await AuditLog.find().sort({ createdAt: -1 }).limit(100).populate('actorId', 'email');
  return res.json({ items });
}));

export const cmsRouter = router;
