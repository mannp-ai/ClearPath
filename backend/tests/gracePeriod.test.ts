// Expected interest was computed independently: principal x rate x days / 365 with real calendar dates.
import { eraFor, planGraduation, projectToRepayment } from '../src/services/finance/gracePeriod';

describe('eraFor', () => {
  it.each([
    ['2014-06-30', 'before-2014'],
    ['2014-07-01', '2014-to-2026'],
    ['2026-06-30', '2014-to-2026'],
    ['2026-07-01', 'on-or-after-2026'],
  ])('%s -> %s', (date, era) => expect(eraFor(date)).toBe(era));
});

describe('projectToRepayment', () => {
  const base = { id: 'u', name: 'Unsub', principal: 10000, rate: 5, subsidized: false, disbursedOn: '2024-09-01' };

  it('accrues interest on an unsubsidized loan from disbursement to the end of grace', () => {
    const r = projectToRepayment({ loans: [base], graduationDate: '2026-05-15' });
    expect(r.graceEnd).toBe('2026-11-15');
    expect(r.repaymentStart).toBe('2026-11-15');
    expect(r.loans[0].accrualDays).toBe(805);
    expect(r.loans[0].interestAccrued).toBe(1102.74);
    expect(r.loans[0].balanceAtRepayment).toBe(11102.74);
  });

  it('accrues nothing on a subsidized loan before repayment', () => {
    const r = projectToRepayment({ loans: [{ ...base, subsidized: true }], graduationDate: '2026-05-15' });
    expect(r.loans[0].interestAccrued).toBe(0);
    expect(r.totalAtRepayment).toBe(10000);
  });

  it('a deferment running past the grace period pushes the first payment back and unsubsidized interest keeps running', () => {
    const r = projectToRepayment({ loans: [base], graduationDate: '2026-05-15', moratoria: [{ kind: 'deferment', start: '2026-11-01', end: '2027-02-01' }] });
    expect(r.repaymentStart).toBe('2027-02-01');
    expect(r.loans[0].accrualDays).toBe(883);
    expect(r.loans[0].interestAccrued).toBe(1209.59);
  });

  it('forbearance accrues on a subsidized loan, deferment does not', () => {
    const sub = { ...base, subsidized: true, principal: 8000, rate: 4, disbursedOn: '2024-09-01' };
    const forb = projectToRepayment({ loans: [sub], graduationDate: '2026-05-15', moratoria: [{ kind: 'forbearance', start: '2025-01-01', end: '2025-01-31' }] });
    expect(forb.loans[0].interestAccrued).toBe(26.3);
    const defer = projectToRepayment({ loans: [sub], graduationDate: '2026-05-15', moratoria: [{ kind: 'deferment', start: '2025-01-01', end: '2025-01-31' }] });
    expect(defer.loans[0].interestAccrued).toBe(0);
  });

  it('a loan paid out after repayment starts accrues nothing here', () => {
    const r = projectToRepayment({ loans: [{ ...base, disbursedOn: '2027-01-01' }], graduationDate: '2026-05-15' });
    expect(r.loans[0].accrualDays).toBe(0);
  });

  it('balance growth over time is non-decreasing and ends at the total owed', () => {
    const r = projectToRepayment({ loans: [base, { ...base, id: 'v', disbursedOn: '2025-09-01' }], graduationDate: '2026-05-15' });
    const owed = r.timeline.map((t) => t.owed);
    expect([...owed].sort((a, b) => a - b)).toEqual(owed);
    expect(owed[owed.length - 1]).toBe(r.totalAtRepayment);
  });
});

describe('planGraduation', () => {
  it('feeds the balance at repayment into the plan engine and reports affordability', () => {
    const r = planGraduation({
      graduationDate: '2027-05-15',
      loans: [{ id: 'a', name: 'Current', principal: 20000, rate: 5.5, subsidized: false, disbursedOn: '2025-09-01' }],
      futureBorrowing: [{ id: 'f', name: 'Next year', principal: 10000, rate: 6.5, subsidized: false, disbursedOn: '2026-09-01' }],
      salary: { startingAnnual: 60000 },
      monthlyExpenses: 2500,
      household: { householdSize: 1, dependents: 0, filingStatus: 'single' },
    });
    expect(r.grace.totalAtRepayment).toBeGreaterThan(30000);
    expect(r.grace.repaymentStart).toBe('2027-11-15');
    const tiered = r.plans.find((p) => p.plan === 'tieredStandard')!;
    expect(tiered.loansCovered).toEqual(['f']); // only the loan paid out after 1 July 2026
    const rap = r.affordability.find((a) => a.plan.startsWith('Repayment Assistance'))!;
    expect(rap.monthlyPayment).toBe(250); // 5% of 60,000 / 12
    expect(rap.shareOfGrossIncome).toBe(5);
    expect(rap.leftAfterExpenses).toBe(2250);
  });
});
