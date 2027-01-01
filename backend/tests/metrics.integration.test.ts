/** Real-MongoDB checks for tracking, reports and feedback; skipped unless MongoDB is reachable. */
import mongoose from 'mongoose';
import request from 'supertest';
import { cleanPath, cleanSource, dayOf, describeAgent, isBot, scrub, speedBucket } from '../src/services/metrics';

const URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
const DB = 'clearpath_metrics_tmp';
let app: import('express').Express;
let up = false;
let admin = '';
let plain = '';

const it_ = (name: string, fn: () => Promise<void>) => it(name, async () => { if (up) await fn(); });
const api = () => request(app);

beforeAll(async () => {
  process.env.JWT_ACCESS_SECRET = 'x'.repeat(40);
  process.env.JOBS_SECRET = 'j'.repeat(40);
  process.env.REPORT_EMAIL = 'team@example.test';
  process.env.MAIL_PROVIDER = 'test';
  try { await mongoose.connect(URI, { dbName: DB, serverSelectionTimeoutMS: 3000 }); up = true; } catch { return; }
  await mongoose.connection.dropDatabase();
  ({ default: app } = await import('../src/server'));
  const { signAccess } = await import('../src/middleware/auth');
  const { User } = await import('../src/models/User');
  const { Loan } = await import('../src/models/Loan');
  const a = await User.create({ email: 'admin@example.test', role: 'SUPER_ADMIN', emailVerified: true, authProvider: 'google' });
  const b = await User.create({ email: 'student@example.test', emailVerified: true, signupSource: 'instagram.com', razorpayOrders: ['order_1'] });
  await User.create({ email: 'second@example.test' });
  await Loan.create({ userId: b._id, name: 'Bank', type: 'Private', balance: 1000, interest_rate: 10, minimum_payment: 100 });
  admin = signAccess(String(a._id), a.sessionVersion);
  plain = signAccess(String(b._id), b.sessionVersion);
}, 30000);

afterAll(async () => { if (up) { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); } });

describe('metrics', () => {
  it('removes personal details and refuses odd input', () => {
    expect(scrub('dup key a.b@mail.com 9876543210 at /x?token=abc')).toBe('dup key [email] [number] at /x');
    expect(cleanPath('/blog/a-b')).toBe('/blog/a-b');
    expect(cleanPath('/reset?token=1')).toBeNull();
    expect(cleanSource('Instagram.com')).toBe('instagram.com');
    expect(cleanSource('<script>')).toBeNull();
    expect(dayOf(new Date('2026-12-20T20:00:00Z'))).toBe('2026-12-21');
  });

  it('groups browsers broadly and ignores bots and odd timings', () => {
    expect(describeAgent('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toEqual({ device: 'Phone', browser: 'Chrome', system: 'Android' });
    expect(describeAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile Instagram 300.0')).toMatchObject({ browser: 'Inside a social app', system: 'iPhone or iPad' });
    expect(isBot('Googlebot/2.1')).toBe(true);
    expect(speedBucket(900)).toBe('Under 1 second');
    expect(speedBucket('900')).toBeNull();
  });

  it_('counts visits and reports the funnel to administrators only', async () => {
    await api().post('/api/v1/metrics/view').send({ path: '/', first: true, source: 'google.com' }).expect(204);
    await api().post('/api/v1/metrics/view').send({ path: '/calculator' }).expect(204);
    await api().post('/api/v1/metrics/view').send({ path: '/reset?token=secret' }).expect(204);
    await api().post('/api/v1/metrics/error').send({ message: 'TypeError for x@y.com', path: '/loans' }).expect(204);
    await api().get('/api/v1/admin/reports').expect(401);
    await api().get('/api/v1/admin/reports').set('Authorization', `Bearer ${plain}`).expect(403);
    const { body } = await api().get('/api/v1/admin/reports?days=7').set('Authorization', `Bearer ${admin}`).expect(200);
    expect(body.funnel.map((f: { count: number }) => f.count)).toEqual([1, 2, 1, 1, 0, 1]);
    expect(body.daily).toHaveLength(7);
    expect(body.daily[0]).toMatchObject({ day: dayOf(), visits: 1, views: 2, signups: 2, errors: 1 });
    expect(body.visitSources).toEqual([{ key: 'google.com', count: 1 }]);
    expect(body.signupSources).toContainEqual({ key: 'instagram.com', count: 1 });
    expect(body.errors[0].key).toBe('web /loans | TypeError for [email]');
    expect(JSON.stringify(body)).not.toContain('@example.test');
    expect(body.entryPages).toEqual([{ key: '/', count: 1 }]);
    expect(body.devices).toEqual([{ key: 'Computer', count: 1 }]);
    expect(body.hours.reduce((sum: number, n: number) => sum + n, 0)).toBe(2);
    expect(body.totals).toEqual({ students: 2, verified: expect.any(Number), loans: 1, plans: 0 });
    // Other staff roles do not get the numbers either.
    const { User } = await import('../src/models/User');
    const { signAccess } = await import('../src/middleware/auth');
    const editor = await User.collection.insertOne({ email: 'editor@example.test', role: 'CONTENT_ADMIN', status: 'active', sessionVersion: 0 });
    await api().get('/api/v1/admin/reports').set('Authorization', `Bearer ${signAccess(String(editor.insertedId), 0)}`).expect(403);
  });

  it_('stores feedback, linked to the person only when signed in', async () => {
    await api().post('/api/v1/feedback').send({ rating: 9 }).expect(422);
    await api().post('/api/v1/feedback').send({ rating: 4, message: 'Clear', page: '/loans' }).expect(201);
    await api().post('/api/v1/feedback').set('Cookie', `access_token=${plain}`).send({ rating: 2 }).expect(201);
    const { Feedback } = await import('../src/models/Metric');
    expect(await Feedback.countDocuments({ userId: { $exists: true, $ne: null } })).toBe(1);
    const { body } = await api().get('/api/v1/admin/reports').set('Authorization', `Bearer ${admin}`).expect(200);
    expect(body.averageRating).toBe(3);
  });

  it_('sends the daily report only with the job secret', async () => {
    await api().post('/api/v1/internal/reports/daily').expect(401);
    const res = await api().post('/api/v1/internal/reports/daily').set('x-jobs-secret', 'j'.repeat(40)).expect(200);
    expect(res.body).toEqual({ sent: true });
  });
});
