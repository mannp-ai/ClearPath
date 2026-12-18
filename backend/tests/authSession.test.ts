import request from 'supertest';
import app from '../src/server';
import { signAccess } from '../src/middleware/auth';
import { User } from '../src/models/User';

jest.mock('../src/models/User', () => ({ User: { findById: jest.fn() } }));

const select = (doc: unknown) => ({ select: jest.fn().mockResolvedValue(doc) });

describe('GET /auth/session', () => {
  beforeAll(() => { process.env.JWT_ACCESS_SECRET = 'x'.repeat(40); });
  beforeEach(() => jest.clearAllMocks());

  it('gives a visitor with no cookies 200 and a null user, without touching the database', async () => {
    const res = await request(app).get('/api/v1/auth/session');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: null });
    expect(User.findById).not.toHaveBeenCalled();
  });

  it('returns 401 for a bad token so the browser can try a refresh', async () => {
    const res = await request(app).get('/api/v1/auth/session').set('Cookie', 'access_token=nope');
    expect(res.status).toBe(401);
  });

  it('returns the user for a valid session', async () => {
    const active = { _id: 'u1', email: 'a@b.co', role: 'USER', status: 'active', sessionVersion: 0 };
    (User.findById as jest.Mock).mockReturnValue(select(active));
    const res = await request(app).get('/api/v1/auth/session').set('Cookie', `access_token=${signAccess('u1', 0)}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('a@b.co');
    expect(res.body.user).not.toHaveProperty('sessionVersion');
    expect(User.findById).toHaveBeenCalledTimes(1); // the middleware's read is reused, not repeated
  });
});

describe('POST /repayment/compare response size', () => {
  it('leaves out the per-loan monthly breakdown but keeps the totals', async () => {
    const active = { _id: 'u1', email: 'a@b.co', role: 'USER', status: 'active', sessionVersion: 0 };
    (User.findById as jest.Mock).mockReturnValue(select(active));
    const loans = [{ id: 'l1', name: 'A', balance: 5000, interest_rate: 5, minimum_payment: 100 }];
    const res = await request(app).post('/api/v1/repayment/compare').set('Cookie', `access_token=${signAccess('u1', 0)}`).send({ loans });
    expect(res.status).toBe(200);
    const months = res.body.avalanche.schedule;
    expect(months.length).toBeGreaterThan(0);
    expect(months.every((m: { loans_detail: unknown[]; total_payment: unknown }) => m.loans_detail.length === 0 && m.total_payment != null)).toBe(true);
  });
});
