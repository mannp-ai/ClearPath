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
  });
});
