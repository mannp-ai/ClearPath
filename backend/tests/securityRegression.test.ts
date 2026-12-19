import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import app from '../src/server';
import { verifyOAuthState } from '../src/services/googleAuth';
import { User } from '../src/models/User';
import { Loan } from '../src/models/Loan';
import { Scenario } from '../src/models/Scenario';

jest.mock('../src/models/User', () => ({ User: { findOne: jest.fn(), findById: jest.fn() } }));
jest.mock('../src/models/Loan', () => ({ Loan: { create: jest.fn(), findOne: jest.fn(), countDocuments: jest.fn() } }));
jest.mock('../src/models/Scenario', () => ({ Scenario: { create: jest.fn(), countDocuments: jest.fn() } }));
jest.mock('../src/models/RefreshToken', () => ({ RefreshToken: { create: jest.fn() } }));

const SECRET = 'test-access-secret-that-is-long-enough-123456';
process.env.JWT_ACCESS_SECRET = SECRET;
app.set('trust proxy', 1);
const mocked = (fn: unknown) => fn as jest.Mock;
const userId = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const cookie = `access_token=${jwt.sign({ sub: userId, ver: 0 }, SECRET, { algorithm: 'HS256', expiresIn: '5m' })}`;
const loan = { name: 'L', type: 'Federal', balance: 100, interest_rate: 1, minimum_payment: 10 };

beforeEach(() => {
  jest.clearAllMocks();
  mocked(User.findById).mockReturnValue({
    select: async () => ({ _id: userId, role: 'USER', status: 'active', sessionVersion: 0 }),
  });
  mocked(Loan.findOne).mockResolvedValue(null);
  mocked(Loan.create).mockResolvedValue({ _id: 'l1' });
});

describe('security regressions', () => {
  it('rejects an import larger than the 50-loan ceiling without touching the database', async () => {
    const res = await request(app).post('/api/v1/loans/import').set('Cookie', cookie)
      .send({ loans: Array.from({ length: 51 }, (_, i) => ({ ...loan, name: `L${i}` })) });
    expect(res.status).toBe(422);
    expect(Loan.create).not.toHaveBeenCalled();
  });

  it('refuses to create or import loans once the account holds 50', async () => {
    mocked(Loan.countDocuments).mockResolvedValue(50);
    const created = await request(app).post('/api/v1/loans').set('Cookie', cookie).send(loan);
    const imported = await request(app).post('/api/v1/loans/import').set('Cookie', cookie).send({ loans: [loan] });
    expect(created.status).toBe(409);
    expect(imported.status).toBe(409);
    expect(Loan.create).not.toHaveBeenCalled();
  });

  it('still creates a loan below the ceiling', async () => {
    mocked(Loan.countDocuments).mockResolvedValue(49);
    const res = await request(app).post('/api/v1/loans').set('Cookie', cookie).send(loan);
    expect(res.status).toBe(201);
  });

  it('runs a bcrypt compare for unknown emails so login timing does not reveal registered accounts', async () => {
    mocked(User.findOne).mockResolvedValue(null);
    const compare = jest.spyOn(bcrypt, 'compare');
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'nobody@example.com', password: 'whatever-123' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
    expect(compare).toHaveBeenCalledTimes(1);
    compare.mockRestore();
  });

  it('blocks repeated failed logins for one email, whatever address they come from', async () => {
    mocked(User.findOne).mockResolvedValue(null);
    const attempt = (i: number, email: string) => request(app).post('/api/v1/auth/login').set('X-Forwarded-For', `203.0.113.${i}`).send({ email, password: 'wrong-password' });
    for (let i = 0; i < 10; i++) expect((await attempt(i, 'target@example.com')).status).toBe(401);
    expect((await attempt(10, ' Target@Example.com ')).status).toBe(429);
    expect((await attempt(11, 'other@example.com')).status).toBe(401);
  });

  it('limits password-reset emails to one address', async () => {
    mocked(User.findOne).mockResolvedValue(null);
    const ask = (i: number) => request(app).post('/api/v1/auth/password-reset/request').set('X-Forwarded-For', `198.51.100.${i}`).send({ email: 'victim@example.com' });
    for (let i = 0; i < 5; i++) expect((await ask(i)).status).toBe(202);
    expect((await ask(5)).status).toBe(429);
  });

  it('refuses to save a plan once the account holds 50', async () => {
    mocked(Scenario.countDocuments).mockResolvedValue(50);
    const res = await request(app).post('/api/v1/scenarios').set('Cookie', cookie).send({ name: 'S', strategy: 'avalanche' });
    expect(res.status).toBe(409);
    expect(Scenario.create).not.toHaveBeenCalled();
  });

  it('answers malformed JSON with 400, not a server error', async () => {
    const res = await request(app).post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
  });

  it('answers an oversized body with 413, not a server error', async () => {
    const res = await request(app).post('/api/v1/loans').set('Cookie', cookie)
      .set('Content-Type', 'application/json').send(JSON.stringify({ pad: 'x'.repeat(1_100_000) }));
    expect(res.status).toBe(413);
  });

  it('rejects state-changing cookie-authenticated requests from untrusted Origin (SEC-02)', async () => {
    const res = await request(app).post('/api/v1/loans').set('Cookie', cookie)
      .set('Origin', 'https://evil.example').send(loan);
    expect(res.status).toBe(403);
    expect(Loan.create).not.toHaveBeenCalled();
  });

  it('rejects arbitrary *.vercel.app origins even when ALLOW_VERCEL_PREVIEWS=true (SEC-01)', async () => {
    const prev = process.env.ALLOW_VERCEL_PREVIEWS;
    process.env.ALLOW_VERCEL_PREVIEWS = 'true';
    try {
      const evil = await request(app).get('/api/health').set('Origin', 'https://evil-attacker.vercel.app');
      expect(evil.status).toBe(403);
      const valid = await request(app).get('/api/health').set('Origin', 'https://clearpath-preview.vercel.app');
      expect(valid.status).toBe(200);
    } finally {
      if (prev === undefined) delete process.env.ALLOW_VERCEL_PREVIEWS;
      else process.env.ALLOW_VERCEL_PREVIEWS = prev;
    }
  });

  it('rate-limits /api/v1/auth/refresh against flood requests (SEC-06)', async () => {
    const ip = '198.51.100.250';
    for (let i = 0; i < 60; i++) {
      const res = await request(app).post('/api/v1/auth/refresh').set('X-Forwarded-For', ip);
      expect(res.status).toBe(401);
    }
    const limited = await request(app).post('/api/v1/auth/refresh').set('X-Forwarded-For', ip);
    expect(limited.status).toBe(429);
  });

  it('normalizes backslash redirects in /api/v1/auth/google (SEC-05)', async () => {
    const prevId = process.env.GOOGLE_CLIENT_ID;
    process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    try {
      const res = await request(app).get('/api/v1/auth/google?redirect=/%5cevil.example');
      expect(res.status).toBe(302);
      const stateParam = new URL(res.headers.location).searchParams.get('state')!;
      const payload = verifyOAuthState(stateParam);
      expect(payload?.redirect).toBe('/loans');
    } finally {
      if (prevId === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = prevId;
    }
  });
});
