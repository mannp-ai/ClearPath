// Free versus Pro, enforced by the server. Real MongoDB, throwaway database; skipped if none is reachable.
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-secret-test-secret-test-secret-123456';

const BASE = process.env.TEST_MONGO_URL || 'mongodb://127.0.0.1:27017';
const DB = `clearpath_pro_tmp_${Date.now()}`;

/* eslint-disable @typescript-eslint/no-explicit-any */
let app: any;
let available = false;
const ids: Record<string, string> = {};
const tokens: Record<string, string> = {};
const api = (method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string, who?: string) => {
  const r = (request(app) as any)[method](`/api/v1${path}`);
  return who ? r.set({ Authorization: `Bearer ${tokens[who]}` }) : r;
};
const guard = (name: string, fn: () => Promise<void>) => it(name, async () => { if (!available) return; await fn(); });

const loans = [{ name: 'Direct Loan', type: 'Federal', currency: 'USD', balance: 20000, interest_rate: 6, minimum_payment: 222 }];
const results = {
  total_debt: '20000.00', total_minimum_payment: '222.00', loan_count: 1, extra_monthly_payment: '100',
  baseline: { strategy: 'baseline', is_amortizing: true, payoff_months: 120, estimated_debt_free_date: 'Jan 2037', total_interest_paid: '6666.66', total_amount_repaid: '26666.66' },
  avalanche: { strategy: 'avalanche', is_amortizing: true, payoff_months: 80, estimated_debt_free_date: 'Sep 2033', total_interest_paid: '4321.09', total_amount_repaid: '24321.09', interest_saved_vs_baseline: '2345.57', time_saved_months_vs_baseline: 40 },
  snowball: { strategy: 'snowball', is_amortizing: true, payoff_months: 80, estimated_debt_free_date: 'Sep 2033', total_interest_paid: '4321.09', total_amount_repaid: '24321.09' },
};

beforeAll(async () => {
  try {
    await mongoose.connect(`${BASE}/${DB}`, { serverSelectionTimeoutMS: 2500 });
    available = true;
  } catch {
    console.warn(`SKIPPED: no MongoDB at ${BASE}; Pro integration tests did not run.`);
    return;
  }
  ({ default: app } = await import('../src/server'));
  const { signAccess } = await import('../src/middleware/auth');
  const { User } = await import('../src/models/User');
  const { Loan } = await import('../src/models/Loan');
  const make = async (who: string, extra: Record<string, unknown> = {}) => {
    const u = await User.create({ email: `${who}@example.test`, role: 'USER', emailVerified: true, authProvider: 'google', ...extra });
    ids[who] = String(u._id);
    tokens[who] = signAccess(ids[who], u.sessionVersion);
  };
  await make('free');
  await make('pro', { plan: 'pro' });
  await make('other', { plan: 'pro' });
  await make('expired', { plan: 'pro', proUntil: new Date(Date.now() - 86_400_000) });
  await make('admin', { role: 'ADMIN' });
  await Loan.create({ userId: ids.pro, ...loans[0], type: loans[0].type as 'Federal' | 'Private' });
});

afterAll(async () => {
  if (available) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const scenario = { name: 'Plan A', strategy: 'avalanche', extraPayment: 100, loanSnapshot: loans, results };

import { access } from '../src/middleware/entitlements';
// These tests cover the gating that applies when access is restricted to sponsored people.
beforeAll(() => { access.everyone = false; });

describe('plan status', () => {
  guard('reports free, pro and expired accurately, and that payments are not connected', async () => {
    expect((await api('get', '/billing/status', 'free')).body).toMatchObject({ plan: 'free', pro: false, paymentsEnabled: false });
    expect((await api('get', '/billing/status', 'pro')).body).toMatchObject({ plan: 'pro', pro: true });
    expect((await api('get', '/billing/status', 'expired')).body).toMatchObject({ plan: 'free', pro: false });
    expect((await api('get', '/billing/status')).status).toBe(401);
  });
  guard('asking for Pro records interest but unlocks nothing', async () => {
    expect((await api('post', '/billing/request-pro', 'free')).status).toBe(200);
    const status = await api('get', '/billing/status', 'free');
    expect(status.body).toMatchObject({ pro: false, requested: true });
    expect((await api('post', '/scenarios', 'free').send(scenario)).status).toBe(402);
  });
  guard('a person cannot grant themselves Pro, and the body cannot smuggle a plan in', async () => {
    expect((await api('put', `/admin/users/${ids.free}/plan`, 'free').send({ plan: 'pro' })).status).toBe(403);
    expect((await api('put', '/auth/preferences', 'free').send({ plan: 'pro' })).status).not.toBe(200);
    expect((await api('get', '/billing/status', 'free')).body.pro).toBe(false);
  });
});

describe('Pro features are locked on the server for Free users', () => {
  const locked: Array<['get' | 'post' | 'put', string, any?]> = [
    ['post', '/scenarios', scenario],
    ['post', '/scenarios/compare', { ids: ['a'.repeat(24), 'b'.repeat(24)] }],
    ['post', '/federal/analyses', { name: 'x', loans: [], borrower: {} }],
    ['get', '/federal/analyses'],
    ['get', '/reminders'],
    ['post', '/reminders', { title: 'x', remindAt: new Date().toISOString() }],
    ['get', `/reports/scenarios/${'a'.repeat(24)}`],
    ['get', `/reports/federal/${'a'.repeat(24)}`],
  ];
  guard('every Pro endpoint answers 402 for Free and for an expired subscription', async () => {
    for (const who of ['free', 'expired']) {
      for (const [m, p, body] of locked) {
        const r = api(m, p, who);
        const res = body ? await r.send(body) : await r;
        expect([m, p, who, res.status, res.body.code]).toEqual([m, p, who, 402, 'PRO_REQUIRED']);
      }
    }
  });
  guard('Free still gets the free features', async () => {
    expect((await api('get', '/loans', 'free')).status).toBe(200);
    expect((await api('get', '/federal/rules', 'free')).status).toBe(200);
    expect((await api('get', '/scenarios', 'free')).status).toBe(200);
    expect((await api('get', '/notifications', 'free')).status).toBe(200);
  });
});

describe('Pro features for a Pro user', () => {
  let scenarioIds: string[] = [];
  guard('saves, lists and compares plans side by side from the saved results', async () => {
    const a = await api('post', '/scenarios', 'pro').send(scenario);
    const b = await api('post', '/scenarios', 'pro').send({ ...scenario, name: 'Plan B', strategy: 'baseline', extraPayment: 0 });
    expect([a.status, b.status]).toEqual([201, 201]);
    scenarioIds = [a.body.scenario._id, b.body.scenario._id];
    const cmp = await api('post', '/scenarios/compare', 'pro').send({ ids: scenarioIds });
    expect(cmp.status).toBe(200);
    expect(cmp.body.rows.map((r: any) => [r.name, r.payoffMonths, r.totalInterest])).toEqual([['Plan A', 80, 4321.09], ['Plan B', 120, 6666.66]]);
    expect(cmp.body.notice).toBeNull();
    expect((await api('post', '/scenarios/compare', 'pro').send({ ids: [scenarioIds[0]] })).status).toBe(422);
  });
  guard('cannot compare or report on another person\'s plans', async () => {
    expect((await api('post', '/scenarios/compare', 'other').send({ ids: scenarioIds })).status).toBe(404);
    expect((await api('get', `/reports/scenarios/${scenarioIds[0]}`, 'other')).status).toBe(404);
    expect((await api('get', '/reports/scenarios/not-an-id', 'pro')).status).toBe(404);
  });
  guard('the PDF is a real PDF containing this person\'s own numbers', async () => {
    const res = await api('get', `/reports/scenarios/${scenarioIds[0]}`, 'pro').buffer(true).parse((r: any, cb: any) => { const c: Buffer[] = []; r.on('data', (d: Buffer) => c.push(d)); r.on('end', () => cb(null, Buffer.concat(c))); });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="clearpath-Plan-A\.pdf"/);
    const text = (res.body as Buffer).toString('latin1');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    for (const expected of ['pro@example.test', 'Direct Loan', '$20,000.00', 'Sep 2033', '$4,321.09', 'Jan 2037', '$6,666.66', 'estimates']) expect(text).toContain(expected);
    // the cross-reference table points at real objects
    const start = Number(text.match(/startxref\n(\d+)/)![1]);
    expect(text.slice(start, start + 4)).toBe('xref');
  });
  guard('saved federal comparisons can be reported on, and only by their owner', async () => {
    const loan = (await api('get', '/loans', 'pro')).body.loans[0];
    const made = await api('post', '/federal/analyses', 'pro').send({ name: 'Fed A', loans: [{ loanId: loan._id, era: '2014-to-2026' }], borrower: { agi: 55000, householdSize: 1, dependents: 0, filingStatus: 'single' } });
    expect(made.status).toBe(201);
    const id = made.body.analysis._id;
    const pdfRes = await api('get', `/reports/federal/${id}`, 'pro').buffer(true).parse((r: any, cb: any) => { const c: Buffer[] = []; r.on('data', (d: Buffer) => c.push(d)); r.on('end', () => cb(null, Buffer.concat(c))); });
    const text = (pdfRes.body as Buffer).toString('latin1');
    expect(text).toContain('Repayment Assistance Plan');
    expect(text).toContain('$229.17'); // RAP: 5% of $55,000 / 12, computed independently
    expect((await api('get', `/reports/federal/${id}`, 'other')).status).toBe(404);
  });
  guard('Pro reminders can be created for recertification and deadlines', async () => {
    const r = await api('post', '/reminders', 'pro').send({ title: 'Recertify my income-driven plan', type: 'recertification', remindAt: new Date(Date.now() + 86_400_000).toISOString(), repeat: 'yearly' });
    expect(r.status).toBe(201);
    expect(r.body.reminder.type).toBe('recertification');
    expect((await api('get', '/reminders', 'other')).body.reminders).toHaveLength(0);
  });
});

describe('admin grants and removes Pro', () => {
  guard('granting Pro unlocks at once, an end date expires it, and removing it relocks', async () => {
    expect((await api('post', '/scenarios', 'free').send(scenario)).status).toBe(402);
    const granted = await api('put', `/admin/users/${ids.free}/plan`, 'admin').send({ plan: 'pro' });
    expect(granted.status).toBe(200);
    expect((await api('post', '/scenarios', 'free').send(scenario)).status).toBe(201);
    await api('put', `/admin/users/${ids.free}/plan`, 'admin').send({ plan: 'pro', proUntil: '2000-01-01' });
    expect((await api('post', '/scenarios', 'free').send(scenario)).status).toBe(402);
    await api('put', `/admin/users/${ids.free}/plan`, 'admin').send({ plan: 'pro', proUntil: '2999-01-01' });
    expect((await api('get', '/billing/status', 'free')).body.pro).toBe(true);
    await api('put', `/admin/users/${ids.free}/plan`, 'admin').send({ plan: 'free' });
    expect((await api('post', '/scenarios', 'free').send(scenario)).status).toBe(402);
    expect((await api('put', `/admin/users/${ids.free}/plan`, 'admin').send({ plan: 'gold' })).status).toBe(422);
    expect((await api('put', '/admin/users/not-an-id/plan', 'admin').send({ plan: 'pro' })).status).toBe(404);
  });
  guard('existing saved plans stay readable and deletable after Pro ends', async () => {
    const list = await api('get', '/scenarios', 'free');
    expect(list.body.scenarios.length).toBeGreaterThan(0);
    expect((await api('delete', `/scenarios/${list.body.scenarios[0]._id}`, 'free')).status).toBe(200);
  });
  guard('plan changes are written to the audit log', async () => {
    const { AuditLog } = await import('../src/models/AuditLog');
    expect(await AuditLog.countDocuments({ action: 'plan.changed' })).toBeGreaterThanOrEqual(4);
  });
});
