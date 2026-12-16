import { isPro } from '../src/middleware/entitlements';

describe('free for everyone (default)', () => {
  it('opens every feature to a signed-in person on any plan, and to nobody signed out', () => {
    expect(isPro({ plan: 'free' })).toBe(true);
    expect(isPro({})).toBe(true);
    expect(isPro(null)).toBe(false);
  });
});
