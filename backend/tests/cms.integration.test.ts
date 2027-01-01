/** Real-MongoDB checks for the CMS; skipped unless MongoDB is reachable. */
import mongoose from 'mongoose';
import request from 'supertest';
import { parseBlocks } from '../../frontend/src/lib/richtext';

const URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
const DB = 'clearpath_cms_tmp';
let app: import('express').Express;
let up = false;
const token: Record<string, string> = {};

const call = (method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string, who?: string) => {
  const req = request(app)[method](`/api/v1/cms${path}`);
  return who ? req.set('Authorization', `Bearer ${token[who]}`) : req;
};
const post = { type: 'post', title: 'First article', slug: 'first-article', body: 'Hello' };
const pdf = Buffer.from('%PDF-1.4 test').toString('base64');

beforeAll(async () => {
  process.env.JWT_ACCESS_SECRET = 'x'.repeat(40);
  try { await mongoose.connect(URI, { dbName: DB, serverSelectionTimeoutMS: 3000 }); up = true; } catch { return; }
  await mongoose.connection.dropDatabase();
  ({ default: app } = await import('../src/server'));
  const { signAccess } = await import('../src/middleware/auth');
  const { User } = await import('../src/models/User');
  for (const role of ['USER', 'CONTENT_ADMIN', 'HR_ADMIN', 'SUPPORT_ADMIN', 'SUPER_ADMIN'] as const) {
    const u = await User.create({ email: `${role.toLowerCase()}@example.test`, role, status: 'active', emailVerified: true, authProvider: 'local', passwordHash: 'x', totpEnabled: role !== 'USER' });
    token[role] = signAccess(String(u._id), u.sessionVersion);
  }
}, 30000);

afterAll(async () => { if (up) { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); } });

const it_ = (name: string, fn: () => Promise<void>) => it(name, async () => { if (up) await fn(); });

describe('CMS', () => {
  it_('keeps drafts private and shows changes as soon as they are published', async () => {
    const made = await call('post', '/admin/content', 'CONTENT_ADMIN').send(post).expect(201);
    await call('get', '/public/content/post/first-article').expect(404);
    expect((await call('get', '/public/content?type=post')).body.items).toHaveLength(0);
    await call('put', `/admin/content/${made.body.item._id}`, 'CONTENT_ADMIN').send({ ...post, status: 'published' }).expect(200);
    const live = await call('get', '/public/content/post/first-article').expect(200);
    expect(live.body.item.body).toBe('Hello');
    expect(live.body.item.updatedBy).toBeUndefined();
    await call('put', `/admin/content/${made.body.item._id}`, 'CONTENT_ADMIN').send(post).expect(200);
    await call('get', '/public/content/post/first-article').expect(404);
  });

  it_('enforces each role on the server', async () => {
    await call('post', '/admin/content').send(post).expect(401);
    await call('post', '/admin/content', 'USER').send(post).expect(403);
    await call('post', '/admin/content', 'HR_ADMIN').send({ ...post, slug: 'x' }).expect(403);
    await call('get', '/admin/applications', 'CONTENT_ADMIN').expect(403);
    await call('get', '/admin/enquiries', 'HR_ADMIN').expect(403);
    await call('get', '/admin/media', 'SUPPORT_ADMIN').expect(403);
    await call('get', '/admin/activity', 'CONTENT_ADMIN').expect(403);
  });

  it_('refuses to publish an unconfirmed testimonial or partner, and unsafe links', async () => {
    await call('post', '/admin/content', 'CONTENT_ADMIN').send({ type: 'testimonial', title: 'Quote', slug: 'q', authorName: 'A', status: 'published' }).expect(422);
    await call('post', '/admin/content', 'CONTENT_ADMIN').send({ type: 'partner', title: 'Org', slug: 'org', status: 'published' }).expect(422);
    await call('post', '/admin/content', 'CONTENT_ADMIN').send({ type: 'partner', title: 'Org', slug: 'org', url: 'javascript:alert(1)' }).expect(422);
  });

  it_('takes applications for open roles only, and only PDF resumes', async () => {
    const job = { type: 'job', title: 'Engineer', slug: 'engineer' };
    const made = await call('post', '/admin/content', 'HR_ADMIN').send(job).expect(201);
    const body = { jobSlug: 'engineer', name: 'Sam Lee', email: 'sam@example.test', resume: { filename: 'cv.pdf', data: pdf } };
    await call('post', '/uploads/application').send(body).expect(404);
    await call('put', `/admin/content/${made.body.item._id}`, 'HR_ADMIN').send({ ...job, status: 'published' }).expect(200);
    await call('post', '/uploads/application').send({ ...body, resume: { filename: 'cv.pdf', data: Buffer.from('<html>').toString('base64') } }).expect(422);
    await call('post', '/uploads/application').send(body).expect(201);
    const { items } = (await call('get', '/admin/applications', 'HR_ADMIN').expect(200)).body;
    const file = await call('get', `/admin/applications/${items[0]._id}/resume`, 'HR_ADMIN').expect(200);
    expect(file.headers['content-disposition']).toContain('attachment');
    const { Media } = await import('../src/models/Cms');
    const resume = await Media.findOne({ purpose: 'resume' });
    await call('get', `/public/media/${resume!.key}`).expect(404);
  });

  it_('stores contact messages, ignores bots, and records admin actions', async () => {
    const msg = { name: 'Ana', email: 'ana@example.test', subject: 'Help', message: 'I need help with my account.' };
    await call('post', '/public/contact').send(msg).expect(201);
    await call('post', '/public/contact').send({ ...msg, website: 'http://spam' }).expect(201);
    expect((await call('get', '/admin/enquiries', 'SUPPORT_ADMIN')).body.items).toHaveLength(1);
    const actions = (await call('get', '/admin/activity', 'SUPER_ADMIN')).body.items.map((i: { action: string }) => i.action);
    expect(actions).toEqual(expect.arrayContaining(['cms.create', 'cms.publish', 'cms.unpublish', 'cms.resume-download']));
  });

  it_('accepts public reviews as drafts requiring consent and keeps them private until published', async () => {
    await call('post', '/public/review').send({ name: 'Raj', email: 'raj@example.test', title: 'Helpful', rating: 5, message: 'Really clear payoff breakdown.', consent: false }).expect(422);
    await call('post', '/public/review').send({ name: 'Raj', email: 'raj@example.test', title: 'Helpful', rating: 5, message: 'Really clear payoff breakdown.', consent: true }).expect(201);
    expect((await call('get', '/public/content?type=testimonial')).body.items).toHaveLength(0);
    const drafts = (await call('get', '/admin/content?type=testimonial', 'CONTENT_ADMIN')).body.items;
    expect(drafts).toHaveLength(1);
    expect(drafts[0].rating).toBe(5);
    expect(drafts[0].status).toBe('draft');
  });

  it_('hides the retired lessons only once every new lesson is published', async () => {
    const { Content } = await import('../src/models/Cms');
    const { STARTER_LESSONS, RETIRED_SLUGS } = await import('../src/services/learn/starter');
    const old = RETIRED_SLUGS[0];
    await Content.create({ type: 'lesson', title: 'Old', slug: old, status: 'published' });
    await call('post', '/admin/learn/starter', 'CONTENT_ADMIN').expect(201);
    await Content.updateMany({ type: 'lesson', slug: { $ne: STARTER_LESSONS[0].slug } }, { status: 'published' });
    await call('get', `/public/content/lesson/${old}`).expect(200);
    await Content.updateMany({ type: 'lesson' }, { status: 'published' });
    await call('get', `/public/content/lesson/${old}`).expect(404);
    expect((await call('get', '/public/content?type=lesson')).body.items).toHaveLength(STARTER_LESSONS.length);
  });

  it_('removes only week-old unverified accounts that hold no loan', async () => {
    const { User } = await import('../src/models/User');
    const { Loan } = await import('../src/models/Loan');
    const { removeUnverifiedAccounts } = await import('../src/routes/auth');
    const old = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    const make = (email: string, extra: object = {}) => User.collection.insertOne({ email, role: 'USER', status: 'active', emailVerified: false, createdAt: old, ...extra });
    await make('stale@example.test');
    await make('recent@example.test', { createdAt: new Date() });
    await make('verified@example.test', { emailVerified: true });
    const holder = await make('holder@example.test');
    await Loan.collection.insertOne({ userId: holder.insertedId });
    await removeUnverifiedAccounts();
    const left = (await User.find({ email: /^(stale|recent|verified|holder)@/ }).select('email')).map((u) => u.email).sort();
    expect(left).toEqual(['holder@example.test', 'recent@example.test', 'verified@example.test']);
  });

  it_('lets an admin delete only unconfirmed accounts without loans', async () => {
    const { User } = await import('../src/models/User');
    const { Loan } = await import('../src/models/Loan');
    const remove = (id: unknown, who = 'SUPER_ADMIN') => request(app).delete(`/api/v1/admin/users/${id}`).set('Authorization', `Bearer ${token[who]}`);
    const make = async (email: string, extra: object = {}) => (await User.collection.insertOne({ email, role: 'USER', status: 'active', emailVerified: false, ...extra })).insertedId;
    const junk = await make('junk@example.test');
    const confirmed = await make('confirmed@example.test', { emailVerified: true });
    const holder = await make('borrower@example.test');
    await Loan.collection.insertOne({ userId: holder });
    await remove(junk, 'USER').expect(403);
    await remove(confirmed).expect(409);
    await remove(holder).expect(409);
    await remove(junk).expect(204);
    expect(await User.findById(junk)).toBeNull();
  });
});

describe('page text formatting', () => {
  it('turns plain text into headings, lists and paragraphs without any HTML', () => {
    expect(parseBlocks('## Title\n\nOne\ntwo\n\n- a\n- b\n\n<script>x</script>')).toEqual([
      { kind: 'h', text: 'Title' }, { kind: 'p', text: 'One two' }, { kind: 'ul', items: ['a', 'b'] }, { kind: 'p', text: '<script>x</script>' },
    ]);
  });
});
