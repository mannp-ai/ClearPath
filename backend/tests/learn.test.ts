/** The learning centre's illustrations must agree with the real engine, and its starter lessons must be well formed. */
import { calculateBaseline } from '../src/services/finance/repayment';
import { STARTER_LESSONS } from '../src/services/learn/starter';
import { monthlyPayment, payOff } from '../../frontend/src/lib/learnMath';

describe('learning centre', () => {
  it('matches the repayment engine for a single loan', () => {
    for (const [balance, rate, payment] of [[10000, 6, 111], [1000, 24, 30], [30000, 9, 400]]) {
      const engine = calculateBaseline([{ id: '1', name: 'x', balance, interest_rate: rate, minimum_payment: payment }]);
      const mine = payOff(balance, rate, payment)!;
      expect(mine.months).toBe(engine.payoff_months);
      expect(Math.abs(mine.interest - Number(engine.total_interest_paid))).toBeLessThan(1);
    }
    expect(payOff(1000, 24, 20)).toBeNull();
    expect(monthlyPayment(10000, 6, 10)).toBeCloseTo(111.03, 1);
  });

  it('has unique lessons with sources, a stage and working related links', () => {
    const slugs = new Set(STARTER_LESSONS.map((l) => l.slug));
    expect(slugs.size).toBe(STARTER_LESSONS.length);
    for (const l of STARTER_LESSONS) {
      expect(l.sources).toContain('https://');
      expect([1, 2, 3, 4, 5]).toContain(l.stage);
      for (const r of l.related.split(',')) expect(slugs).toContain(r);
    }
  });
});
