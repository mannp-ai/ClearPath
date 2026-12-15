import { allocate, compareWindfall } from '../src/services/finance/windfall';
import { calculateBaseline } from '../src/services/finance/repayment';
import Decimal from 'decimal.js';

const loans = [
  { id: 'a', name: 'High rate', balance: 10000, interest_rate: 8, minimum_payment: 150 },
  { id: 'b', name: 'Low rate', balance: 4000, interest_rate: 4, minimum_payment: 90 },
];
const now = new Date('2027-01-15T00:00:00Z');
const by = (r: ReturnType<typeof compareWindfall>, s: string) => r.options.find((o) => o.strategy === s)!;

describe('allocate', () => {
  const balances = new Map(loans.map((l) => [l.id, new Decimal(l.balance)]));
  it('highest rate first fills the highest-rate loan before the next', () => {
    const { applied, left } = allocate('highest-rate', 12000, loans, balances);
    expect(applied.get('a')!.toNumber()).toBe(10000);
    expect(applied.get('b')!.toNumber()).toBe(2000);
    expect(left.toNumber()).toBe(0);
  });
  it('smallest balance first starts with the smaller loan', () => {
    const { applied } = allocate('smallest-balance', 5000, loans, balances);
    expect(applied.get('b')!.toNumber()).toBe(4000);
    expect(applied.get('a')!.toNumber()).toBe(1000);
  });
  it('custom amounts are capped by balance and by the amount received', () => {
    const { applied, left } = allocate('custom', 3000, loans, balances, { a: 2000, b: 5000 });
    expect(applied.get('a')!.toNumber()).toBe(2000);
    expect(applied.get('b')!.toNumber()).toBe(1000); // only 1,000 of the 3,000 is left
    expect(left.toNumber()).toBe(0);
  });
  it('anything above the total owed stays as cash', () => {
    const { left } = allocate('highest-rate', 20000, loans, balances);
    expect(left.toNumber()).toBe(6000);
  });
});

describe('compareWindfall', () => {
  it('keeping the money matches the baseline exactly', () => {
    const r = compareWindfall({ loans, amount: 3000, receivedInMonths: 0 }, now);
    const cash = by(r, 'keep-cash');
    expect(cash.interestSavedVsBaseline).toBe(0);
    expect(cash.monthsSavedVsBaseline).toBe(0);
    expect(cash.cashRetained).toBe(3000);
    const engine = calculateBaseline(loans.map((l) => ({ ...l })), now);
    expect(r.baseline.totalInterest).toBe(engine.total_interest_paid!.toNumber());
    expect(r.baseline.payoffMonths).toBe(engine.payoff_months);
  });

  it('paying the highest rate first saves at least as much interest as any other split', () => {
    const r = compareWindfall({ loans, amount: 3000, receivedInMonths: 0, custom: { b: 3000 } }, now);
    const high = by(r, 'highest-rate').interestSavedVsBaseline!;
    expect(high).toBeGreaterThan(0);
    expect(high).toBeGreaterThanOrEqual(by(r, 'smallest-balance').interestSavedVsBaseline!);
    expect(high).toBeGreaterThanOrEqual(by(r, 'custom').interestSavedVsBaseline!);
    expect(by(r, 'highest-rate').monthsSavedVsBaseline!).toBeGreaterThan(0);
  });

  it('balances after the windfall reflect what was applied', () => {
    const r = compareWindfall({ loans, amount: 3000, receivedInMonths: 0 }, now);
    const after = by(r, 'highest-rate').balancesAfter;
    expect(after.find((b) => b.loanId === 'a')!.balance).toBe(7000);
    expect(after.find((b) => b.loanId === 'b')!.balance).toBe(4000);
  });

  it('a windfall that clears everything leaves the rest as cash and ends repayment at once', () => {
    const r = compareWindfall({ loans, amount: 20000, receivedInMonths: 0 }, now);
    const high = by(r, 'highest-rate');
    expect(high.cashRetained).toBe(6000);
    expect(high.balancesAfter.every((b) => b.balance === 0)).toBe(true);
    expect(high.payoffMonths).toBe(0);
  });

  it('a later windfall is applied to the balances at that date, and interest already paid counts', () => {
    const r = compareWindfall({ loans, amount: 3000, receivedInMonths: 6 }, now);
    const engine = calculateBaseline(loans.map((l) => ({ ...l })), now);
    const sixth = engine.schedule[5].loans_detail.find((d) => d.loan_id === 'a')!.closing_balance.toNumber();
    expect(by(r, 'highest-rate').balancesAfter.find((b) => b.loanId === 'a')!.balance).toBeCloseTo(sixth - 3000, 2);
    // the later the money arrives, the less interest it saves
    const now0 = compareWindfall({ loans, amount: 3000, receivedInMonths: 0 }, now);
    expect(by(r, 'highest-rate').interestSavedVsBaseline!).toBeLessThan(by(now0, 'highest-rate').interestSavedVsBaseline!);
  });

  it('warns when minimum payments cannot cover the interest', () => {
    const r = compareWindfall({ loans: [{ id: 'x', name: 'Stuck', balance: 100000, interest_rate: 9, minimum_payment: 100 }], amount: 500, receivedInMonths: 0 }, now);
    expect(by(r, 'highest-rate').warning).toMatch(/insufficient/);
    expect(by(r, 'highest-rate').totalInterest).toBeNull();
  });

  it('states its assumptions and never claims guaranteed savings', () => {
    const r = compareWindfall({ loans, amount: 1000, receivedInMonths: 0, recurring: { monthlyIncrease: 100 } }, now);
    expect(r.assumptions.join(' ')).toMatch(/servicer/);
    expect(r.assumptions.join(' ')).toMatch(/recurring extra of 100/);
    expect(JSON.stringify(r)).not.toMatch(/guarantee/i);
  });
});
