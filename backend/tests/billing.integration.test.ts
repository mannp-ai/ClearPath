// Paid time is money: real MongoDB, throwaway database, Razorpay replaced by a stand-in. Skipped if no database.
import crypto from 'crypto';
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-secret-test-secret-test-secret-123456';
Object.assign(process.env, { PAYMENTS_ENABLED: 'true', RAZORPAY_KEY_ID: 'rzp_test_fake', RAZORPAY_KEY_SECRET: 'fake_secret' });

const BASE = process.env.TEST_MONGO_URL || 'mongodb://127.0.0.1:27017';

/* eslint-disable @typescript-eslint/no-explicit-any */
let app: any;
let available = false;
let userId = '';
let token = '';
const realFetch = global.fetch;

beforeAll(async () => {
  try {
    await mongoose.connect(`${BASE}/clearpath_billing_tmp_${Date.now()}`, { serverSelectionTimeoutMS: 2500 });
    available = true;
  } catch {
    console.warn(`SKIPPED: no MongoDB at ${BASE}; billing tests did not run.`);
    return;
  }
  ({ default: app } = await import('../src/server'));
  const { signAccess } = await import('../src/middleware/auth');
  const { User } = await import('../src/models/User');
  const u = await User.create({ email: 'buyer@example.test', role: 'USER', emailVerified: true, authProvider: 'google' });
  userId = String(u._id);
  token = signAccess(userId, u.sessionVersion);
  global.fetch = (async (url: any) => new Response(JSON.stringify({ id: String(url).split('/').pop(), amount: 10000, currency: 'INR', status: 'paid', notes: { userId, period: 'monthly' } }))) as typeof fetch;
}, 60000); // the first compile of the server can be slow

afterAll(async () => {
  global.fetch = realFetch;
  if (available) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const pay = (order: string) => request(app).post('/api/v1/billing/verify').set({ Authorization: `Bearer ${token}` }).send({
  razorpay_order_id: order,
  razorpay_payment_id: 'pay_1',
  razorpay_signature: crypto.createHmac('sha256', 'fake_secret').update(`${order}|pay_1`).digest('hex'),
});
const days = async () => {
  const u = await mongoose.connection.collection('users').findOne({ _id: new mongoose.Types.ObjectId(userId) });
  return Math.round((u!.proUntil.getTime() - Date.now()) / 86_400_000);
};

it('counts every payment confirmed at the same moment, and each only once', async () => {
  if (!available) return;
  const answers = await Promise.all(['order_a', 'order_b', 'order_c'].map(pay));
  expect(answers.map((r) => r.status)).toEqual([200, 200, 200]);
  expect(await days()).toBe(90);
  await Promise.all([pay('order_a'), pay('order_a')]);
  expect(await days()).toBe(90);
});

it('does not put an end date on a pass an admin left open', async () => {
  if (!available) return;
  const users = mongoose.connection.collection('users');
  const _id = new mongoose.Types.ObjectId(userId);
  await users.updateOne({ _id }, { $set: { plan: 'pro' }, $unset: { proUntil: '' } });
  expect((await pay('order_d')).status).toBe(200);
  expect((await users.findOne({ _id }))!.proUntil).toBeUndefined();
});
