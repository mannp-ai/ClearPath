// Expected figures were computed independently (Python, Decimal) from the rule text, not copied from the code.
import { CURRENT_RULE_VERSION_ID, RULE_VERSIONS, getRuleVersion } from '../src/services/rules/federalRules';
import { amortizingPayment, compareFederalPlans, ibrMonthlyPayment, rapMonthlyPayment, simulate, tieredTermMonths } from '../src/services/finance/federalPlans';

const rules = getRuleVersion()!;
const D = (value: { toNumber(): number }) => value.toNumber();

describe('rule versions', () => {
  it('records sources, a review date and what could not be verified', () => {
    expect(rules.id).toBe(CURRENT_RULE_VERSION_ID);
    expect(RULE_VERSIONS.length).toBeGreaterThan(0);
    expect(rules.lastReviewed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Object.values(rules.sources).every((s) => s.url.startsWith('https://'))).toBe(true);
    expect(rules.unresolved.length).toBeGreaterThan(0);
    expect(rules.standardTenYear.verification).toBe('unverified');
    expect(getRuleVersion('no-such-version')).toBeUndefined();
  });
});

describe('RAP payment', () => {
  it.each([
    [8000, 0, 10],
    [10000, 0, 10],
    [12000, 0, 10],
    [20000, 0, 16.67], // boundary belongs to the lower band
    [55000, 0, 229.17],
    [55000, 2, 129.17],
    [100000, 0, 750],
    [100001, 0, 833.34], // boundary: the whole income is charged at 10 percent above $100,000
    [12000, 1, 10], // the minimum holds after the dependent reduction
  ])('agi %p, %p dependents -> %p a month', (agi, dependents, expected) => {
    expect(D(rapMonthlyPayment(agi, dependents, rules))).toBe(expected);
  });
  it('treats zero or negative income as the minimum', () => {
    expect(D(rapMonthlyPayment(0, 0, rules))).toBe(10);
    expect(D(rapMonthlyPayment(-500, 0, rules))).toBe(10);
  });
});

describe('IBR payment', () => {
  it.each([
    [50000, 1, 217.17],
    [30000, 1, 50.5],
    [80000, 4, 254.17],
    [20000, 1, 0], // income below 150% of the poverty guideline
  ])('agi %p household %p -> %p a month', (agi, household, expected) => {
    expect(D(ibrMonthlyPayment(agi, household, rules))).toBe(expected);
  });
});

describe('standard plans', () => {
  it.each([
    [0.01, 120],
    [24999.99, 120],
    [25000, 180],
    [49999.99, 180],
    [50000, 240],
    [99999.99, 240],
    [100000, 300],
    [250000, 300],
  ])('principal %p -> %p months', (principal, months) => {
    expect(tieredTermMonths(principal, rules)).toBe(months);
  });
  it('amortizes to the cent, including a zero rate', () => {
    expect(D(amortizingPayment(10000, 6, 120))).toBe(111.02);
    expect(D(amortizingPayment(20000, 5, 180))).toBe(158.16);
    expect(D(amortizingPayment(60000, 7, 240))).toBe(465.18);
    expect(D(amortizingPayment(12000, 0, 120))).toBe(100);
  });
});

describe('simulation', () => {
  const start = new Date('2027-01-01T00:00:00Z');
  it('repays a zero-interest loan exactly', () => {
    const r = simulate({ loans: [{ id: 'a', balance: 1000, rate: 0 }], start, payment: () => amortizingPayment(1000, 0, 10) });
    expect(r.months).toBe(10);
    expect(D(r.totalPaid)).toBe(1000);
    expect(D(r.totalInterest)).toBe(0);
  });
  it('a standard-plan loan ends at its term with about the expected total paid', () => {
    const r = simulate({ loans: [{ id: 'a', balance: 10000, rate: 6 }], start, payment: () => amortizingPayment(10000, 6, 120) });
    // a payment rounded to the cent can leave a few cents owing, which a final small payment clears
    expect([120, 121]).toContain(r.months);
    expect(D(r.totalPaid)).toBeGreaterThan(13320);
    expect(D(r.totalPaid)).toBeLessThan(13324);
    expect(r.remaining.toNumber()).toBe(0);
  });
  it('never lets a balance go negative or lose money', () => {
    const r = simulate({ loans: [{ id: 'a', balance: 500, rate: 5 }, { id: 'b', balance: 300, rate: 9 }], start, payment: () => amortizingPayment(800, 6, 12) });
    expect(r.remaining.toNumber()).toBe(0);
    expect(D(r.totalPaid)).toBeCloseTo(500 + 300 + D(r.totalInterest), 1);
  });
});

describe('compareFederalPlans', () => {
  const borrower = { agi: 55000, householdSize: 1, dependents: 0, filingStatus: 'single' as const };

  it('models the plans for loans made before July 2026', () => {
    const { plans, ruleVersionId } = compareFederalPlans({ borrower, loans: [{ id: 'a', name: 'Old loan', balance: 30000, interest_rate: 6.5, era: '2014-to-2026' }], start: new Date('2027-01-01T00:00:00Z') });
    const by = Object.fromEntries(plans.map((p) => [p.plan, p]));
    expect(ruleVersionId).toBe(CURRENT_RULE_VERSION_ID);
    expect(by.standard.eligible && by.rap.eligible && by.ibr.eligible).toBe(true);
    expect(by.tieredStandard.eligible).toBe(false);
    expect(by.rap.initialMonthlyPayment).toBe(229.17);
    expect(by.ibr.initialMonthlyPayment).toBe(258.83); // (55000 - 23940) x 10% / 12
    expect(by.standard.initialMonthlyPayment).toBe(D(amortizingPayment(30000, 6.5, 120)));
    expect(by.standard.verification).toBe('unverified');
    expect(by.standard.officialDetermination).toMatch(/servicer/);
  });

  it('applies the tiered term to loans made from July 2026 and keeps pre-2026 loans out of it', () => {
    const { plans } = compareFederalPlans({
      borrower,
      loans: [
        { id: 'a', name: 'Old', balance: 20000, interest_rate: 6, era: '2014-to-2026' },
        { id: 'b', name: 'New', balance: 40000, interest_rate: 6.5, era: 'on-or-after-2026' },
      ],
    });
    const tiered = plans.find((p) => p.plan === 'tieredStandard')!;
    expect(tiered.loansCovered).toEqual(['b']);
    expect(tiered.loansExcluded.map((l) => l.id)).toEqual(['a']);
    expect(tiered.name).toMatch(/20 years/); // total principal 60,000 -> 20-year band
    expect(plans.find((p) => p.plan === 'standard')!.loansCovered).toEqual(['a']);
    expect(plans.find((p) => p.plan === 'ibr')!.loansCovered).toEqual(['a']);
  });

  it('excludes Parent PLUS loans from RAP and IBR', () => {
    const { plans } = compareFederalPlans({ borrower, loans: [{ id: 'p', name: 'Parent PLUS', balance: 10000, interest_rate: 8, era: 'on-or-after-2026', parentPlus: true }] });
    expect(plans.find((p) => p.plan === 'rap')!.eligible).toBe(false);
    expect(plans.find((p) => p.plan === 'ibr')!.eligible).toBe(false);
    expect(plans.find((p) => p.plan === 'tieredStandard')!.eligible).toBe(true);
  });

  it('RAP waives unpaid interest, adds the principal match and forgives after 360 payments', () => {
    const { plans } = compareFederalPlans({ borrower: { ...borrower, agi: 20000 }, loans: [{ id: 'a', name: 'Big', balance: 100000, interest_rate: 7, era: '2014-to-2026' }], start: new Date('2027-01-01T00:00:00Z') });
    const rap = plans.find((p) => p.plan === 'rap')!;
    expect(rap.initialMonthlyPayment).toBe(16.67);
    expect(rap.forgivenAfterMonths).toBe(360);
    expect(rap.interestWaived).toBeGreaterThan(150000); // roughly 583 a month of interest is never charged
    expect(rap.principalMatched).toBeGreaterThan(5000); // the match tops each month up to the payment
    expect(rap.forgiven).toBeGreaterThan(93900);
    expect(rap.forgiven).toBeLessThan(94100);
    expect(rap.remainingBalance).toBe(0);
    // every payment went to interest (it was below the monthly interest), so the original 100,000 is
    // accounted for exactly by the principal match plus what was forgiven
    expect(rap.totalPaid!).toBeCloseTo(rap.totalInterest!, 1);
    expect(rap.principalMatched + rap.forgiven).toBeCloseTo(100000, 0);
  });

  it('IBR lets unpaid interest grow the balance and forgives after 240 payments', () => {
    const { plans } = compareFederalPlans({ borrower: { ...borrower, agi: 30000 }, loans: [{ id: 'a', name: 'Big', balance: 90000, interest_rate: 7, era: '2014-to-2026' }] });
    const ibr = plans.find((p) => p.plan === 'ibr')!;
    expect(ibr.forgivenAfterMonths).toBe(240);
    expect(ibr.forgiven).toBeGreaterThan(90000); // the balance grew before it was forgiven
    expect(ibr.interestWaived).toBe(0);
  });

  it('income growth raises RAP payments over time', () => {
    const base = compareFederalPlans({ borrower, loans: [{ id: 'a', name: 'L', balance: 60000, interest_rate: 6, era: '2014-to-2026' }] }).plans.find((p) => p.plan === 'rap')!;
    const grown = compareFederalPlans({ borrower: { ...borrower, incomeGrowthPct: 3 }, loans: [{ id: 'a', name: 'L', balance: 60000, interest_rate: 6, era: '2014-to-2026' }] }).plans.find((p) => p.plan === 'rap')!;
    expect(grown.finalMonthlyPayment!).toBeGreaterThan(base.finalMonthlyPayment!);
    expect(grown.payoffMonths!).toBeLessThanOrEqual(base.payoffMonths!);
  });

  it('refuses an unknown rule version', () => {
    expect(() => compareFederalPlans({ borrower, loans: [], ruleVersionId: 'x' })).toThrow('Unknown rule version');
  });

  it('explains differences without inventing advice', () => {
    const { differences } = compareFederalPlans({ borrower, loans: [{ id: 'a', name: 'L', balance: 30000, interest_rate: 6.5, era: '2014-to-2026' }] });
    expect(differences.join(' ')).toMatch(/lowest starting payment/);
    expect(differences.join(' ')).not.toMatch(/should|recommend|best/i);
  });
});
