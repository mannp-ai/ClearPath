import Decimal from 'decimal.js';
import { RuleVersion, Verification, getRuleVersion } from '../rules/federalRules';

Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_UP });

// Rounding: every payment and monthly interest charge is rounded to the cent, half up (the same rule as the
// existing repayment engine). The statute text read does not specify rounding, so this is an assumption.
const cents = (value: Decimal) => value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
const MAX_MONTHS = 600;

export type DisbursementEra = 'before-2014' | '2014-to-2026' | 'on-or-after-2026';
export type PlanId = 'standard' | 'tieredStandard' | 'rap' | 'ibr';

export interface FederalLoanInput {
  id: string;
  name: string;
  balance: number;
  interest_rate: number;
  era: DisbursementEra;
  parentPlus?: boolean;
}

export interface BorrowerInput {
  agi: number;
  householdSize: number;
  dependents: number;
  filingStatus: 'single' | 'married-joint' | 'married-separate' | 'head-of-household';
  incomeGrowthPct?: number;
}

export interface PlanResult {
  plan: PlanId;
  name: string;
  verification: Verification;
  eligible: boolean;
  eligibility: string;
  loansCovered: string[];
  loansExcluded: Array<{ id: string; reason: string }>;
  initialMonthlyPayment: number | null;
  finalMonthlyPayment: number | null;
  payoffMonths: number | null;
  payoffDate: string | null;
  totalPaid: number | null;
  totalInterest: number | null;
  interestWaived: number;
  principalMatched: number;
  forgiven: number;
  forgivenAfterMonths: number | null;
  remainingBalance: number;
  yearly: Array<{ year: number; paid: number; interestCharged: number; endBalance: number }>;
  assumptions: string[];
  explanation: string;
  officialDetermination: string;
}

const OFFICIAL =
  'This is an estimate. Only your loan servicer or the Department of Education can confirm which plans you qualify for and your actual payment.';

// ---------------------------------------------------------------------------------------------- pure formulas

export function rapMonthlyPayment(agi: number, dependents: number, rules: RuleVersion): Decimal {
  const { baseBands, minMonthly, perDependent } = rules.rap;
  const income = new Decimal(Math.max(0, agi));
  const band = baseBands.find((b) => b.upTo === null || income.lte(b.upTo)) ?? baseBands[baseBands.length - 1];
  const annualBase = band.annualAmount !== undefined ? new Decimal(band.annualAmount) : income.times(band.rate ?? 0);
  const monthly = annualBase.div(12).minus(new Decimal(perDependent).times(Math.max(0, dependents)));
  return cents(Decimal.max(new Decimal(minMonthly), monthly));
}

export function povertyGuideline(householdSize: number, rules: RuleVersion): Decimal {
  const { household1, additionalPerPerson } = rules.poverty;
  return new Decimal(household1).plus(new Decimal(additionalPerPerson).times(Math.max(1, householdSize) - 1));
}

export function ibrMonthlyPayment(agi: number, householdSize: number, rules: RuleVersion): Decimal {
  const floor = povertyGuideline(householdSize, rules).times(rules.ibr.povertyMultiple);
  const discretionary = Decimal.max(0, new Decimal(Math.max(0, agi)).minus(floor));
  return cents(discretionary.times(rules.ibr.rate).div(12));
}

export function tieredTermMonths(totalPrincipal: number, rules: RuleVersion): number {
  const band = rules.tieredStandard.bands.find((b) => b.below === null || totalPrincipal < b.below)!;
  return band.years * 12;
}

export function amortizingPayment(balance: number, annualRatePct: number, months: number): Decimal {
  const principal = new Decimal(balance);
  const monthlyRate = new Decimal(annualRatePct).div(100).div(12);
  if (monthlyRate.isZero()) return cents(principal.div(months));
  const factor = new Decimal(1).plus(monthlyRate).pow(-months);
  return cents(principal.times(monthlyRate).div(new Decimal(1).minus(factor)));
}

// ------------------------------------------------------------------------------------------------ simulation

interface SimOptions {
  loans: Array<{ id: string; balance: number; rate: number }>;
  start: Date;
  payment: (month: number) => Decimal;
  waiveUnpaidInterest?: boolean;
  principalMatchMax?: number;
  forgiveAfterPayments?: number;
}

interface SimResult {
  initialPayment: Decimal;
  finalPayment: Decimal;
  months: number | null;
  totalPaid: Decimal;
  totalInterest: Decimal;
  waived: Decimal;
  matched: Decimal;
  forgiven: Decimal;
  forgivenAfter: number | null;
  remaining: Decimal;
  yearly: PlanResult['yearly'];
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
}

export function simulate(options: SimOptions): SimResult {
  const state = options.loans.map((loan) => ({ id: loan.id, balance: new Decimal(loan.balance), monthlyRate: new Decimal(loan.rate).div(100).div(12), rate: loan.rate }));
  const yearly = new Map<number, { paid: Decimal; interest: Decimal; end: Decimal }>();
  let totalPaid = new Decimal(0);
  let totalInterest = new Decimal(0);
  let waived = new Decimal(0);
  let matched = new Decimal(0);
  let forgiven = new Decimal(0);
  let forgivenAfter: number | null = null;
  let initialPayment = new Decimal(0);
  let finalPayment = new Decimal(0);
  let months: number | null = null;

  const totalBalance = () => state.reduce((sum, loan) => sum.plus(loan.balance), new Decimal(0));
  // Principal goes to the highest rate first; the text read does not say how a servicer splits a payment.
  const byRate = [...state].sort((a, b) => b.rate - a.rate || a.id.localeCompare(b.id));
  const reduce = (amount: Decimal): Decimal => {
    let left = amount;
    for (const loan of byRate) {
      if (left.lte(0)) break;
      const take = Decimal.min(left, loan.balance);
      loan.balance = loan.balance.minus(take);
      left = left.minus(take);
    }
    return amount.minus(left);
  };

  for (let month = 1; month <= MAX_MONTHS; month++) {
    if (totalBalance().lte(0)) {
      months = month - 1;
      break;
    }
    const interests = state.map((loan) => cents(loan.balance.times(loan.monthlyRate)));
    const monthInterest = interests.reduce((sum, value) => sum.plus(value), new Decimal(0));
    const owed = totalBalance().plus(monthInterest);
    const scheduled = options.payment(month);
    if (month === 1) initialPayment = scheduled;
    finalPayment = scheduled;
    const payment = Decimal.min(scheduled, owed);
    const interestPaid = Decimal.min(payment, monthInterest);
    const unpaid = monthInterest.minus(interestPaid);
    let charged = monthInterest;

    if (unpaid.gt(0)) {
      if (options.waiveUnpaidInterest) {
        waived = waived.plus(unpaid);
        charged = interestPaid;
      } else {
        // Unpaid interest is added to the loans it belongs to.
        state.forEach((loan, i) => {
          const share = monthInterest.isZero() ? new Decimal(0) : interests[i].times(unpaid).div(monthInterest);
          loan.balance = loan.balance.plus(cents(share));
        });
      }
    }
    const principalPaid = reduce(payment.minus(interestPaid));
    if (options.principalMatchMax && payment.gt(0) && principalPaid.lt(options.principalMatchMax)) {
      const target = Decimal.min(options.principalMatchMax, payment);
      matched = matched.plus(reduce(target.minus(principalPaid)));
    }
    totalPaid = totalPaid.plus(payment);
    totalInterest = totalInterest.plus(charged);

    const year = addMonths(options.start, month - 1).getUTCFullYear();
    const row = yearly.get(year) ?? { paid: new Decimal(0), interest: new Decimal(0), end: new Decimal(0) };
    row.paid = row.paid.plus(payment);
    row.interest = row.interest.plus(charged);
    row.end = totalBalance();
    yearly.set(year, row);

    if (options.forgiveAfterPayments && month === options.forgiveAfterPayments && totalBalance().gt(0.005)) {
      forgiven = totalBalance();
      forgivenAfter = month;
      state.forEach((loan) => (loan.balance = new Decimal(0)));
      row.end = new Decimal(0);
      months = month;
      break;
    }
    if (totalBalance().lte(0.005)) {
      state.forEach((loan) => (loan.balance = new Decimal(0)));
      row.end = new Decimal(0);
      months = month;
      break;
    }
  }

  return {
    initialPayment,
    finalPayment,
    months,
    totalPaid,
    totalInterest,
    waived,
    matched,
    forgiven,
    forgivenAfter,
    remaining: totalBalance(),
    yearly: [...yearly.entries()].map(([year, row]) => ({ year, paid: cents(row.paid).toNumber(), interestCharged: cents(row.interest).toNumber(), endBalance: cents(row.end).toNumber() })),
  };
}

// --------------------------------------------------------------------------------------------- plan builders

function dateLabel(start: Date, months: number): string {
  return addMonths(start, months).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function finish(
  base: Pick<PlanResult, 'plan' | 'name' | 'verification' | 'eligibility' | 'assumptions' | 'explanation'>,
  covered: FederalLoanInput[],
  excluded: PlanResult['loansExcluded'],
  sim: SimResult | null,
  start: Date,
): PlanResult {
  const empty = sim === null;
  const n = (value: Decimal | undefined) => (value ? cents(value).toNumber() : 0);
  return {
    ...base,
    eligible: !empty,
    loansCovered: covered.map((loan) => loan.id),
    loansExcluded: excluded,
    initialMonthlyPayment: empty ? null : n(sim.initialPayment),
    finalMonthlyPayment: empty ? null : n(sim.finalPayment),
    payoffMonths: empty ? null : sim.months,
    payoffDate: empty || sim.months === null ? null : dateLabel(start, sim.months),
    totalPaid: empty ? null : n(sim.totalPaid),
    totalInterest: empty ? null : n(sim.totalInterest),
    interestWaived: empty ? 0 : n(sim.waived),
    principalMatched: empty ? 0 : n(sim.matched),
    forgiven: empty ? 0 : n(sim.forgiven),
    forgivenAfterMonths: empty ? null : sim.forgivenAfter,
    remainingBalance: empty ? 0 : n(sim.remaining),
    yearly: empty ? [] : sim.yearly,
    officialDetermination: OFFICIAL,
  };
}

export interface CompareOptions {
  loans: FederalLoanInput[];
  borrower: BorrowerInput;
  start?: Date;
  ruleVersionId?: string;
  // Plans to leave out of the result (and out of the comparison notes). Defaults to none.
  exclude?: PlanId[];
}

export function compareFederalPlans(options: CompareOptions): { ruleVersionId: string; plans: PlanResult[]; differences: string[] } {
  const rules = getRuleVersion(options.ruleVersionId);
  if (!rules) throw new Error('Unknown rule version');
  const start = options.start ?? new Date();
  const { loans, borrower } = options;
  const growth = new Decimal(borrower.incomeGrowthPct ?? 0).div(100);
  const agiInMonth = (month: number) => new Decimal(borrower.agi).times(new Decimal(1).plus(growth).pow(Math.floor((month - 1) / 12)));
  const totalPrincipal = loans.reduce((sum, loan) => sum + loan.balance, 0);
  const asSim = (list: FederalLoanInput[]) => list.map((loan) => ({ id: loan.id, balance: loan.balance, rate: loan.interest_rate }));
  const split = (test: (loan: FederalLoanInput) => string | null) => {
    const covered: FederalLoanInput[] = [];
    const excluded: PlanResult['loansExcluded'] = [];
    for (const loan of loans) {
      const reason = test(loan);
      if (reason) excluded.push({ id: loan.id, reason });
      else covered.push(loan);
    }
    return { covered, excluded };
  };
  const plans: PlanResult[] = [];

  // Standard, ten years (loans made before 1 July 2026)
  {
    const { covered, excluded } = split((loan) => (loan.era === 'on-or-after-2026' ? 'Loans made on or after 1 July 2026 use the tiered standard plan instead.' : null));
    const months = rules.standardTenYear.years * 12;
    const fixed = covered.reduce((sum, loan) => sum.plus(amortizingPayment(loan.balance, loan.interest_rate, months)), new Decimal(0));
    const sim = covered.length ? simulate({ loans: asSim(covered), start, payment: () => fixed }) : null;
    plans.push(
      finish(
        {
          plan: 'standard',
          name: 'Standard, 10 years',
          verification: rules.standardTenYear.verification,
          eligibility: covered.length ? 'Indicator: applies to loans made before 1 July 2026.' : 'No loans made before 1 July 2026.',
          assumptions: ['A fixed payment that repays each loan in 120 months.', rules.standardTenYear.note],
          explanation: 'The payment depends on the balance and interest rate, not on your income. It is usually the highest monthly payment and the lowest total interest.',
        },
        covered,
        excluded,
        sim,
        start,
      ),
    );
  }

  // Tiered standard (loans made on or after 1 July 2026)
  {
    const { covered, excluded } = split((loan) => (loan.era === 'on-or-after-2026' ? null : 'The tiered standard plan applies only to loans made on or after 1 July 2026.'));
    const months = tieredTermMonths(totalPrincipal, rules);
    const fixed = covered.reduce((sum, loan) => sum.plus(amortizingPayment(loan.balance, loan.interest_rate, months)), new Decimal(0));
    const sim = covered.length ? simulate({ loans: asSim(covered), start, payment: () => fixed }) : null;
    plans.push(
      finish(
        {
          plan: 'tieredStandard',
          name: `Standard, tiered (${months / 12} years)`,
          verification: rules.tieredStandard.verification,
          eligibility: covered.length ? 'Indicator: applies to loans made on or after 1 July 2026.' : 'No loans made on or after 1 July 2026.',
          assumptions: [`Term set by your total principal of ${Math.round(totalPrincipal).toLocaleString('en-US')} across all loans entered.`, rules.tieredStandard.note],
          explanation: 'A fixed payment over a term that gets longer as the amount borrowed grows, so larger balances have a lower payment but pay more interest.',
        },
        covered,
        excluded,
        sim,
        start,
      ),
    );
  }

  // Repayment Assistance Plan
  {
    const { covered, excluded } = split((loan) => (loan.parentPlus ? 'Parent PLUS loans cannot use RAP.' : null));
    const initial = rapMonthlyPayment(borrower.agi, borrower.dependents, rules);
    const sim = covered.length
      ? simulate({
          loans: asSim(covered),
          start,
          payment: (month) => rapMonthlyPayment(agiInMonth(month).toNumber(), borrower.dependents, rules),
          waiveUnpaidInterest: true,
          principalMatchMax: rules.rap.principalMatchMax,
          forgiveAfterPayments: rules.rap.forgivenessPayments,
        })
      : null;
    plans.push(
      finish(
        {
          plan: 'rap',
          name: 'Repayment Assistance Plan (RAP)',
          verification: rules.rap.verification,
          eligibility: covered.length ? 'Indicator: RAP is for Direct Loans other than Parent PLUS loans.' : 'No loans that can use RAP.',
          assumptions: [
            `Payment is a share of adjusted gross income (${borrower.filingStatus === 'married-separate' ? 'your own income only, as you file separately' : 'as reported on your return'}), reduced by $${rules.rap.perDependent} a month per dependent, with a $${rules.rap.minMonthly} minimum. Starting payment ${initial.toFixed(2)}.`,
            'Unpaid interest each month is not charged, and the plan adds up to $50 of principal reduction when your payment reduces principal by less than $50 (read as: total reduction up to the lesser of $50 or your payment).',
            `The balance is forgiven after ${rules.rap.forgivenessPayments} qualifying monthly payments. Income is held ${growth.isZero() ? 'flat' : `growing ${borrower.incomeGrowthPct}% a year`}.`,
            rules.rap.note,
          ],
          explanation: 'The payment follows your income and dependents, not your balance. When it does not cover the interest, the unpaid interest is not charged, so the balance does not grow.',
        },
        covered,
        excluded,
        sim,
        start,
      ),
    );
  }

  // Income-based repayment (loans made 1 July 2014 to 30 June 2026)
  {
    const { covered, excluded } = split((loan) => {
      if (loan.parentPlus) return 'Parent PLUS loans are not modelled for IBR.';
      if (loan.era === 'before-2014') return 'IBR for loans made before 1 July 2014 has different terms and is not modelled.';
      if (loan.era === 'on-or-after-2026') return 'Loans made on or after 1 July 2026 cannot use IBR.';
      return null;
    });
    const initial = ibrMonthlyPayment(borrower.agi, borrower.householdSize, rules);
    const sim = covered.length
      ? simulate({
          loans: asSim(covered),
          start,
          payment: (month) => ibrMonthlyPayment(agiInMonth(month).toNumber(), borrower.householdSize, rules),
          forgiveAfterPayments: rules.ibr.forgivenessPayments,
        })
      : null;
    plans.push(
      finish(
        {
          plan: 'ibr',
          name: 'Income-Based Repayment (IBR)',
          verification: rules.ibr.verification,
          eligibility: covered.length ? 'Indicator: IBR for loans made from 1 July 2014 to 30 June 2026.' : 'No loans in the IBR range that this tool models.',
          assumptions: [
            `Payment is ${Math.round(rules.ibr.rate * 100)}% of income above ${rules.ibr.povertyMultiple * 100}% of the ${rules.poverty.year} poverty guideline for a household of ${borrower.householdSize}. Starting payment ${initial.toFixed(2)}.`,
            'Unpaid interest is added to the balance, and no cap at the standard payment is applied.',
            `The balance is forgiven after ${rules.ibr.forgivenessPayments} monthly payments (20 years).`,
            rules.ibr.note,
            rules.poverty.note,
          ],
          explanation: 'The payment follows your income above a protected amount. A low payment can leave the balance growing, and forgiveness may follow after many years.',
        },
        covered,
        excluded,
        sim,
        start,
      ),
    );
  }

  const shown = plans.filter((plan) => !options.exclude?.includes(plan.plan));
  return { ruleVersionId: rules.id, plans: shown, differences: explainDifferences(shown) };
}

const dollars = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function explainDifferences(plans: PlanResult[]): string[] {
  const live = plans.filter((plan) => plan.eligible && plan.initialMonthlyPayment !== null);
  const notes: string[] = [];
  if (live.length > 1) {
    const lowest = live.reduce((a, b) => (a.initialMonthlyPayment! <= b.initialMonthlyPayment! ? a : b));
    const cheapest = live.filter((p) => p.totalInterest !== null).reduce((a, b) => (a.totalInterest! <= b.totalInterest! ? a : b));
    notes.push(`${lowest.name} has the lowest starting payment (${dollars(lowest.initialMonthlyPayment!)}).`);
    if (cheapest.plan !== lowest.plan) notes.push(`${cheapest.name} has the lowest total interest (${dollars(cheapest.totalInterest!)}), so the lowest payment is not the cheapest plan.`);
  }
  if (live.some((plan) => plan.forgiven > 0)) notes.push('Forgiven balances are shown separately. This tool does not estimate any tax on forgiven amounts.');
  notes.push('Plans cover different sets of loans where the rules differ by loan; the loans each plan covers are listed with it.');
  return notes;
}
