// End-to-end API checks for the six modules against a real MongoDB, using a throwaway database that is dropped after.
// Needs a MongoDB reachable at TEST_MONGO_URL (default: local). If none is reachable the suite is skipped, and says so.
import mongoose from 'mongoose';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.JOBS_SECRET = 'jobs-secret-jobs-secret-jobs-secret-1234';

const BASE = process.env.TEST_MONGO_URL || 'mongodb://127.0.0.1:27017';
const DB = `clearpath_modules_tmp_${Date.now()}`;

/* eslint-disable @typescript-eslint/no-explicit-any */
let app: any;
let signAccess: (id: string, v: number) => string;
let available = false;
const ids: Record<string, string> = {};
const tokens: Record<string, string> = {};
const loanIds: Record<string, string[]> = { a: [], b: [] };

const as = (who: string) => ({ Authorization: `Bearer ${tokens[who]}` });
const api = (method: 'get' | 'post' | 'put' | 'patch' | 'delete', path: string, who?: string) => {
  const r = (request(app) as any)[method](`/api/v1${path}`);
  return who ? r.set(as(who)) : r;
};

beforeAll(async () => {
  try {
    await mongoose.connect(`${BASE}/${DB}`, { serverSelectionTimeoutMS: 2500 });
    available = true;
  } catch {
    console.warn(`SKIPPED: no MongoDB at ${BASE}; module integration tests did not run.`);
    return;
  }
  ({ default: app } = await import('../src/server'));
  ({ signAccess } = await import('../src/middleware/auth'));
  const { User } = await import('../src/models/User');
  const { Loan } = await import('../src/models/Loan');
  const { Program } = await import('../src/models/Programs');
  for (const [who, role] of [['a', 'USER'], ['b', 'USER'], ['admin', 'ADMIN']] as const) {
    const u = await User.create({ email: `${who}@example.test`, role, emailVerified: true, authProvider: 'google', plan: who === 'admin' ? 'free' : 'pro' });
    ids[who] = String(u._id);
    tokens[who] = signAccess(ids[who], u.sessionVersion);
  }
  const mk = async (who: string, name: string, type: string, balance: number, rate: number, min: number, currency = 'USD') => {
    const l = await Loan.create({ userId: ids[who], name, type: type as 'Federal' | 'Private', balance, interest_rate: rate, minimum_payment: min, currency });
    loanIds[who].push(String(l._id));
  };
  await mk('a', 'Federal A', 'Federal', 30000, 6.5, 330);
  await mk('a', 'Private A', 'Private', 8000, 9, 120);
  await mk('a', 'Federal EUR', 'Federal', 1000, 3, 20, 'EUR');
  await mk('b', 'Federal B', 'Federal', 12000, 5, 130);
  await Program.syncIndexes();
  await (await import('../src/models/Actions')).ActionItem.syncIndexes();
  await (await import('../src/models/Notifications')).Notification.syncIndexes();
});

afterAll(async () => {
  if (available) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

const guard = (name: string, fn: () => Promise<void>) => it(name, async () => { if (!available) return; await fn(); });
const borrower = { agi: 55000, householdSize: 1, dependents: 0, filingStatus: 'single' };

import { access } from '../src/middleware/entitlements';
// These tests cover the gating that applies when access is restricted to sponsored people.
beforeAll(() => { access.everyone = false; });

describe('authentication and ownership', () => {
  const routes: Array<['get' | 'post' | 'put' | 'delete', string]> = [
    ['get', '/federal/rules'], ['post', '/federal/compare'], ['get', '/federal/analyses'], ['post', '/planner/graduation'], ['get', '/planner/plans'],
    ['post', '/windfall/compare'], ['get', '/windfall/scenarios'], ['get', '/programs/match'], ['get', '/programs/profile'], ['get', '/actions'],
    ['post', '/actions/generate'], ['get', '/reminders'], ['get', '/notifications'],
  ];
  guard('every module endpoint rejects a signed-out request', async () => {
    for (const [m, p] of routes) expect((await api(m, p)).status).toBe(401);
  });
  guard('admin endpoints reject a normal user', async () => {
    expect((await api('get', '/admin/programs', 'a')).status).toBe(403);
    expect((await api('post', '/admin/programs/seed', 'a')).status).toBe(403);
    expect((await api('post', '/admin/rule-changes', 'a').send({})).status).toBe(403);
  });
  guard('the job endpoint needs the shared secret', async () => {
    expect((await request(app).post('/api/v1/internal/jobs/run')).status).toBe(401);
    expect((await request(app).post('/api/v1/internal/jobs/run').set('x-jobs-secret', 'wrong')).status).toBe(401);
    expect((await request(app).post('/api/v1/internal/jobs/run').set('x-jobs-secret', process.env.JOBS_SECRET!)).status).toBe(200);
  });
});

describe('M1 federal plans', () => {
  guard('compares plans for the user\'s own loan and records the rule version', async () => {
    const res = await api('post', '/federal/compare', 'a').send({ loans: [{ loanId: loanIds.a[0], era: '2014-to-2026' }], borrower });
    expect(res.status).toBe(200);
    expect(res.body.ruleVersionId).toBe('us-federal-2026-07-01');
    expect(res.body.rules.unresolved.length).toBeGreaterThan(0);
    expect(res.body.plans.find((p: any) => p.plan === 'rap').initialMonthlyPayment).toBe(229.17);
  });
  guard('cannot use another user\'s loan', async () => {
    const res = await api('post', '/federal/compare', 'a').send({ loans: [{ loanId: loanIds.b[0], era: '2014-to-2026' }], borrower });
    expect(res.status).toBe(404);
  });
  guard('rejects private and non-USD loans, bad input and duplicates', async () => {
    expect((await api('post', '/federal/compare', 'a').send({ loans: [{ loanId: loanIds.a[1], era: '2014-to-2026' }], borrower })).status).toBe(422);
    expect((await api('post', '/federal/compare', 'a').send({ loans: [{ loanId: loanIds.a[2], era: '2014-to-2026' }], borrower })).status).toBe(422);
    expect((await api('post', '/federal/compare', 'a').send({ loans: [], borrower })).status).toBe(422);
    expect((await api('post', '/federal/compare', 'a').send({ loans: [{ loanId: 'nope', era: '2014-to-2026' }], borrower })).status).toBe(422);
    expect((await api('post', '/federal/compare', 'a').send({ loans: [{ loanId: loanIds.a[0], era: '2014-to-2026' }], borrower: { ...borrower, agi: -1 } })).status).toBe(422);
    const dup = { loanId: loanIds.a[0], era: '2014-to-2026' };
    expect((await api('post', '/federal/compare', 'a').send({ loans: [dup, dup], borrower })).status).toBe(422);
  });
  guard('saved analyses are private to their owner', async () => {
    const made = await api('post', '/federal/analyses', 'a').send({ name: 'Mine', loans: [{ loanId: loanIds.a[0], era: '2014-to-2026' }], borrower });
    expect(made.status).toBe(201);
    const id = made.body.analysis._id;
    expect((await api('get', `/federal/analyses/${id}`, 'a')).status).toBe(200);
    expect((await api('get', `/federal/analyses/${id}`, 'b')).status).toBe(404);
    expect((await api('delete', `/federal/analyses/${id}`, 'b')).status).toBe(404);
    expect((await api('get', '/federal/analyses', 'b')).body.analyses).toHaveLength(0);
    expect((await api('get', '/federal/analyses/not-an-id', 'a')).status).toBe(404);
    expect((await api('delete', `/federal/analyses/${id}`, 'a')).status).toBe(200);
  });
});

describe('M6 graduation planner', () => {
  const plan = {
    graduationDate: '2027-05-15',
    loans: [{ name: 'Current', principal: 20000, rate: 5.5, subsidized: false, disbursedOn: '2025-09-01' }],
    futureBorrowing: [{ name: 'Next', principal: 10000, rate: 6.5, subsidized: false, disbursedOn: '2026-09-01' }],
    salary: { startingAnnual: 60000 },
    monthlyExpenses: 2500,
    household: { householdSize: 1, dependents: 0, filingStatus: 'single' },
  };
  guard('projects grace-period interest and plan affordability', async () => {
    const res = await api('post', '/planner/graduation', 'a').send(plan);
    expect(res.status).toBe(200);
    expect(res.body.grace.repaymentStart).toBe('2027-11-15');
    expect(res.body.grace.totalAtRepayment).toBeGreaterThan(30000);
  });
  guard('validates input', async () => {
    expect((await api('post', '/planner/graduation', 'a').send({ ...plan, loans: [], futureBorrowing: [] })).status).toBe(422);
    expect((await api('post', '/planner/graduation', 'a').send({ ...plan, graduationDate: '2027-13-40' })).status).toBe(422);
    expect((await api('post', '/planner/graduation', 'a').send({ ...plan, moratoria: [{ kind: 'deferment', start: '2027-02-01', end: '2027-01-01' }] })).status).toBe(422);
  });
  guard('saved plans persist per user', async () => {
    const made = await api('post', '/planner/plans', 'a').send({ name: 'Plan 1', ...plan });
    expect(made.status).toBe(201);
    expect((await api('get', '/planner/plans', 'a')).body.plans).toHaveLength(1);
    expect((await api('get', '/planner/plans', 'b')).body.plans).toHaveLength(0);
    expect((await api('get', `/planner/plans/${made.body.plan._id}`, 'b')).status).toBe(404);
  });
});

describe('M5 windfall', () => {
  guard('compares options using the user\'s own USD loans', async () => {
    const res = await api('post', '/windfall/compare', 'a').send({ amount: 3000, receivedInMonths: 0, loanIds: [loanIds.a[0], loanIds.a[1]] });
    expect(res.status).toBe(200);
    expect(res.body.options.find((o: any) => o.strategy === 'highest-rate').interestSavedVsBaseline).toBeGreaterThan(0);
  });
  guard('blocks mixed currencies, foreign loans and bad amounts', async () => {
    expect((await api('post', '/windfall/compare', 'a').send({ amount: 1000, receivedInMonths: 0 })).status).toBe(422); // user a holds USD and EUR loans
    expect((await api('post', '/windfall/compare', 'a').send({ amount: 1000, receivedInMonths: 0, loanIds: [loanIds.b[0]] })).status).toBe(404);
    expect((await api('post', '/windfall/compare', 'a').send({ amount: -5, receivedInMonths: 0, loanIds: [loanIds.a[0]] })).status).toBe(422);
    expect((await api('post', '/windfall/compare', 'a').send({ amount: 100, receivedInMonths: 0, loanIds: [loanIds.a[0]], custom: { [loanIds.b[0]]: 100 } })).status).toBe(422);
  });
  guard('scenarios are saved, private and deletable', async () => {
    const made = await api('post', '/windfall/scenarios', 'b').send({ name: 'Bonus', amount: 2000, receivedInMonths: 1, loanIds: [loanIds.b[0]] });
    expect(made.status).toBe(201);
    expect((await api('get', '/windfall/scenarios', 'a')).body.scenarios).toHaveLength(0);
    expect((await api('delete', `/windfall/scenarios/${made.body.scenario._id}`, 'a')).status).toBe(404);
    expect((await api('delete', `/windfall/scenarios/${made.body.scenario._id}`, 'b')).status).toBe(200);
  });
});

describe('M2 programs', () => {
  guard('admin seeds verified programs once, idempotently', async () => {
    const first = await api('post', '/admin/programs/seed', 'admin');
    expect(first.body.added).toBe(2);
    expect((await api('post', '/admin/programs/seed', 'admin')).body.added).toBe(0);
  });
  guard('rejects a program without an https official source or with a script link', async () => {
    const base = { slug: 'x-program', name: 'X', category: 'state', description: 'd', eligibility: {}, benefit: 'b', lastVerified: '2026-12-15', sourceUrl: 'https://example.gov/x' };
    expect((await api('post', '/admin/programs', 'admin').send({ ...base, sourceUrl: 'http://example.gov/x' })).status).toBe(422);
    expect((await api('post', '/admin/programs', 'admin').send({ ...base, applyUrl: 'javascript:alert(1)' })).status).toBe(422);
    expect((await api('post', '/admin/programs', 'admin').send({ ...base, sourceUrl: undefined })).status).toBe(422);
    expect((await api('post', '/admin/programs', 'admin').send(base)).status).toBe(201);
    expect((await api('post', '/admin/programs', 'admin').send(base)).status).toBe(409);
  });
  guard('matches by profile and never says "eligible"', async () => {
    const before = await api('get', '/programs/match', 'a');
    expect(before.body.hasProfile).toBe(false);
    const saved = await api('put', '/programs/profile', 'a').send({ occupation: 'High school teacher', yearsOfService: 6, publicServiceJob: 'yes', state: 'tx' });
    expect(saved.status).toBe(200);
    expect(saved.body.profile.state).toBe('TX');
    const res = await api('get', '/programs/match', 'a');
    const tlf = res.body.matches.find((m: any) => m.slug === 'teacher-loan-forgiveness');
    expect(tlf.status).toBe('potential');
    expect(tlf.toConfirm.length).toBeGreaterThan(0);
    expect(tlf.applyUrl).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/"eligible"|you are eligible|guaranteed/i);
    expect(res.body.matches.find((m: any) => m.slug === 'public-service-loan-forgiveness').verificationNotice).toBeTruthy();
  });
  guard('a different user\'s profile is separate, and strict input is enforced', async () => {
    expect((await api('get', '/programs/profile', 'b')).body.profile).toBeNull();
    expect((await api('put', '/programs/profile', 'b').send({ ssn: '123-45-6789' })).status).toBe(422);
    expect((await api('put', '/programs/profile', 'b').send({ state: 'Texas' })).status).toBe(422);
  });
});

describe('M3 action checklist', () => {
  guard('generates suggestions from real data, idempotently', async () => {
    const first = await api('post', '/actions/generate', 'a');
    expect(first.status).toBe(200);
    expect(first.body.created).toBeGreaterThan(0);
    const titles = first.body.actions.map((a: any) => a.title).join(' | ');
    expect(titles).toMatch(/Compare federal repayment plans/);
    expect(titles).toMatch(/Teacher Loan Forgiveness/);
    const second = await api('post', '/actions/generate', 'a');
    expect(second.body.created).toBe(0);
    expect(second.body.actions).toHaveLength(first.body.actions.length);
    const concurrent = await Promise.all([api('post', '/actions/generate', 'b'), api('post', '/actions/generate', 'b')]);
    expect(concurrent.every((r) => r.status === 200)).toBe(true);
    const mine = await api('get', '/actions', 'b');
    expect(new Set(mine.body.actions.map((a: any) => a.dedupeKey)).size).toBe(mine.body.actions.length);
  });
  guard('no suggestion carries an invented deadline', async () => {
    const res = await api('get', '/actions', 'a');
    for (const a of res.body.actions) if (a.dueDate) expect(['verified', 'estimated', 'user']).toContain(a.dueSource);
  });
  guard('create, complete, reopen and delete; other users cannot touch them', async () => {
    const made = await api('post', '/actions', 'a').send({ title: 'Call servicer', dueDate: '2027-01-10' });
    expect(made.status).toBe(201);
    expect(made.body.action.dueSource).toBe('user');
    const id = made.body.action._id;
    expect((await api('patch', `/actions/${id}`, 'b').send({ status: 'done' })).status).toBe(404);
    const done = await api('patch', `/actions/${id}`, 'a').send({ status: 'done' });
    expect(done.body.action.completedAt).toBeTruthy();
    const reopened = await api('patch', `/actions/${id}`, 'a').send({ status: 'open' });
    expect(reopened.body.action.completedAt).toBeUndefined();
    expect((await api('patch', `/actions/${id}`, 'a').send({})).status).toBe(422);
    expect((await api('patch', `/actions/${id}`, 'a').send({ userId: ids.b })).status).toBe(422);
    expect((await api('delete', `/actions/${id}`, 'b')).status).toBe(404);
    expect((await api('delete', `/actions/${id}`, 'a')).status).toBe(200);
  });
});

describe('M4 reminders and notifications', () => {
  guard('a due reminder becomes one notification, however often it is checked', async () => {
    const past = new Date(Date.now() - 3600_000).toISOString();
    const made = await api('post', '/reminders', 'a').send({ title: 'Check grace period', remindAt: past });
    expect(made.status).toBe(201);
    const [r1, r2] = await Promise.all([api('get', '/notifications', 'a'), api('get', '/notifications', 'a')]);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    const list = await api('get', '/notifications', 'a');
    expect(list.body.notifications.filter((n: any) => n.title === 'Check grace period')).toHaveLength(1);
    expect(list.body.unread).toBe(1);
    expect(list.body.notifications[0].delivery.email).toBe('disabled');
  });
  guard('future reminders stay quiet; repeats move forward without refiring', async () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    await api('post', '/reminders', 'a').send({ title: 'Later', remindAt: future });
    const monthly = await api('post', '/reminders', 'a').send({ title: 'Monthly', remindAt: new Date(Date.now() - 86_400_000).toISOString(), repeat: 'monthly' });
    await api('get', '/notifications', 'a');
    const after = await api('get', '/reminders', 'a');
    const m = after.body.reminders.find((r: any) => r._id === monthly.body.reminder._id);
    expect(new Date(m.remindAt).getTime()).toBeGreaterThan(Date.now());
    const notes = (await api('get', '/notifications', 'a')).body.notifications;
    expect(notes.filter((n: any) => n.title === 'Later')).toHaveLength(0);
    expect(notes.filter((n: any) => n.title === 'Monthly')).toHaveLength(1);
  });
  guard('read state, ownership and validation', async () => {
    const notes = (await api('get', '/notifications', 'a')).body.notifications;
    expect((await api('post', `/notifications/${notes[0]._id}/read`, 'b')).status).toBe(404);
    expect((await api('post', `/notifications/${notes[0]._id}/read`, 'a')).status).toBe(200);
    expect((await api('post', '/notifications/read-all', 'a')).status).toBe(200);
    expect((await api('get', '/notifications', 'a')).body.unread).toBe(0);
    expect((await api('get', '/notifications', 'b')).body.notifications).toHaveLength(0);
    expect((await api('post', '/reminders', 'a').send({ title: '', remindAt: 'tomorrow' })).status).toBe(422);
  });
  guard('email: off by default, recorded as not configured when on, and never blocks the in-app copy', async () => {
    const prefs = await api('put', '/notifications/preferences', 'b').send({ email: true, timezone: 'America/Chicago' });
    expect(prefs.status).toBe(200);
    expect((await api('put', '/notifications/preferences', 'b').send({ timezone: 'Mars/Base' })).status).toBe(422);
    await api('post', '/reminders', 'b').send({ title: 'Email me', remindAt: new Date(Date.now() - 1000).toISOString() });
    const list = await api('get', '/notifications', 'b');
    expect(list.body.notifications).toHaveLength(1);
    expect(list.body.notifications[0].delivery.email).toBe('pending');
    const job = await request(app).post('/api/v1/internal/jobs/run').set('x-jobs-secret', process.env.JOBS_SECRET!);
    expect(job.status).toBe(200);
    const after = (await api('get', '/notifications', 'b')).body.notifications[0];
    expect(['not-configured', 'failed', 'sent']).toContain(after.delivery.email); // SMTP is not configured in tests
    expect(after.delivery.email).not.toBe('sent');
  });
  guard('rule changes need an official https source, are announced to Pro users only', async () => {
    await api('post', '/federal/analyses', 'a').send({ name: 'Old rules', loans: [{ loanId: loanIds.a[0], era: '2014-to-2026' }], borrower });
    const { FederalAnalysis } = await import('../src/models/Planning');
    await FederalAnalysis.updateMany({ userId: ids.a }, { $set: { ruleVersionId: 'us-federal-2025-old' } });
    const body = { ruleVersionId: 'us-federal-2027-01-01', summary: 'Example change', whatChanged: 'A test change.', effectiveDate: '2027-01-01', whyReview: 'Your saved result used older rules.', sourceUrl: 'https://example.gov/rule' };
    expect((await api('post', '/admin/rule-changes', 'admin').send({ ...body, sourceUrl: 'http://x.gov' })).status).toBe(422);
    const res = await api('post', '/admin/rule-changes', 'admin').send(body);
    expect(res.status).toBe(201);
    expect(res.body.change.notified).toBe(2); // a and b are Pro; the free admin is not alerted
    const aNotes = (await api('get', '/notifications', 'a')).body.notifications.filter((n: any) => n.kind === 'rule-change');
    expect(aNotes).toHaveLength(1);
    expect(aNotes[0].sourceUrl).toBe('https://example.gov/rule');
    expect((await api('get', '/notifications', 'b')).body.notifications.filter((n: any) => n.kind === 'rule-change')).toHaveLength(1); // every Pro user hears of it
    expect((await api('get', '/notifications', 'admin')).body.notifications.filter((n: any) => n.kind === 'rule-change')).toHaveLength(0);
    const stored = (await api('get', '/federal/analyses', 'a')).body.analyses[0];
    expect(stored.ruleVersionId).toBe('us-federal-2025-old'); // saved results are never silently changed
  });
});
