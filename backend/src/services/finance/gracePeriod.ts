import Decimal from 'decimal.js';
import { getRuleVersion } from '../rules/federalRules';
import { BorrowerInput, DisbursementEra, FederalLoanInput, PlanResult, compareFederalPlans } from './federalPlans';

Decimal.set({ precision: 50, rounding: Decimal.ROUND_HALF_UP });

const DAY = 86_400_000;
const cents = (value: Decimal) => value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
const utc = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);
const days = (from: Date, to: Date) => Math.max(0, Math.round((to.getTime() - from.getTime()) / DAY));

export interface GraceLoan {
  id: string;
  name: string;
  principal: number;
  rate: number;
  subsidized: boolean;
  disbursedOn: string;
  parentPlus?: boolean;
}
export interface Moratorium {
  kind: 'deferment' | 'forbearance';
  start: string;
  end: string;
}

export interface GraceResult {
  graceEnd: string;
  repaymentStart: string;
  loans: Array<{ id: string; name: string; principal: number; interestAccrued: number; balanceAtRepayment: number; accrualDays: number }>;
  totalPrincipal: number;
  totalInterest: number;
  totalAtRepayment: number;
  timeline: Array<{ date: string; owed: number }>;
  assumptions: string[];
}

export function eraFor(disbursedOn: string): DisbursementEra {
  if (disbursedOn < '2014-07-01') return 'before-2014';
  return disbursedOn < '2026-07-01' ? '2014-to-2026' : 'on-or-after-2026';
}

function accrualDays(loan: GraceLoan, until: Date, moratoria: Moratorium[]): number {
  const from = utc(loan.disbursedOn);
  if (from >= until) return 0;
  if (!loan.subsidized) return days(from, until);
  // Subsidized: no interest while studying, in grace or in deferment; interest does accrue in forbearance.
  return moratoria
    .filter((m) => m.kind === 'forbearance')
    .reduce((sum, m) => sum + days(new Date(Math.max(utc(m.start).getTime(), from.getTime())), new Date(Math.min(utc(m.end).getTime(), until.getTime()))), 0);
}

// Interest that builds up between borrowing and the first payment, by simple daily interest.
export function projectToRepayment(options: { loans: GraceLoan[]; graduationDate: string; graceMonths?: number; moratoria?: Moratorium[] }): GraceResult {
  const rules = getRuleVersion()!;
  const graceMonths = options.graceMonths ?? rules.grace.months;
  const moratoria = options.moratoria ?? [];
  const graceEnd = utc(options.graduationDate);
  graceEnd.setUTCMonth(graceEnd.getUTCMonth() + graceMonths);
  // A deferment or forbearance that is still running when the grace period ends pushes the first payment back.
  let start = new Date(graceEnd);
  for (const m of [...moratoria].sort((a, b) => a.start.localeCompare(b.start))) {
    if (utc(m.start) <= start && utc(m.end) > start) start = utc(m.end);
  }

  const rows = options.loans.map((loan) => {
    const accrual = accrualDays(loan, start, moratoria);
    const interest = cents(new Decimal(loan.principal).times(loan.rate).div(100).times(accrual).div(365));
    return { id: loan.id, name: loan.name, principal: loan.principal, interestAccrued: interest.toNumber(), balanceAtRepayment: cents(new Decimal(loan.principal).plus(interest)).toNumber(), accrualDays: accrual };
  });

  const timeline: GraceResult['timeline'] = [];
  const first = options.loans.reduce((min, loan) => (loan.disbursedOn < min ? loan.disbursedOn : min), iso(start));
  for (let when = utc(first); when <= start && timeline.length < 60; when.setUTCMonth(when.getUTCMonth() + 6)) {
    const owed = options.loans.reduce((sum, loan) => {
      if (utc(loan.disbursedOn) > when) return sum;
      const accrued = new Decimal(loan.principal).times(loan.rate).div(100).times(accrualDays(loan, when, moratoria)).div(365);
      return sum.plus(loan.principal).plus(accrued);
    }, new Decimal(0));
    timeline.push({ date: iso(when), owed: cents(owed).toNumber() });
  }
  timeline.push({ date: iso(start), owed: rows.reduce((sum, r) => sum + r.balanceAtRepayment, 0) });

  const sum = (key: 'principal' | 'interestAccrued' | 'balanceAtRepayment') => cents(rows.reduce((total, r) => total.plus(r[key]), new Decimal(0))).toNumber();
  return {
    graceEnd: iso(graceEnd),
    repaymentStart: iso(start),
    loans: rows,
    totalPrincipal: sum('principal'),
    totalInterest: sum('interestAccrued'),
    totalAtRepayment: sum('balanceAtRepayment'),
    timeline,
    assumptions: [
      `Grace period of ${graceMonths} months after the expected graduation date. ${rules.grace.note}`,
      'Interest is simple daily interest: principal x annual rate x days / 365.',
      'Unsubsidized loans accrue interest from the day each amount is paid out. Subsidized loans are assumed not to accrue interest while studying, in grace or in deferment, and to accrue in forbearance.',
      'Unpaid interest is assumed to be added to the balance when repayment starts, so the first payment is calculated on principal plus interest.',
      'Disbursement dates, rates and any deferment or forbearance are your own inputs. Your servicer\'s figures will differ.',
    ],
  };
}

export interface PlannerInput {
  graduationDate: string;
  graceMonths?: number;
  loans: GraceLoan[];
  futureBorrowing: GraceLoan[];
  moratoria?: Moratorium[];
  salary: { startingAnnual: number; growthPct?: number };
  monthlyExpenses?: number;
  household: { householdSize: number; dependents: number; filingStatus: BorrowerInput['filingStatus'] };
}

export interface PlannerResult {
  ruleVersionId: string;
  grace: GraceResult;
  plans: PlanResult[];
  differences: string[];
  affordability: Array<{ plan: string; monthlyPayment: number; shareOfGrossIncome: number; leftAfterExpenses: number | null }>;
  assumptions: string[];
}

// Pre-graduation planning: the balance a student will start repayment with, and what each federal plan would ask for.
export function planGraduation(input: PlannerInput, now: Date = new Date()): PlannerResult {
  const all = [...input.loans, ...input.futureBorrowing];
  const grace = projectToRepayment({ loans: all, graduationDate: input.graduationDate, graceMonths: input.graceMonths, moratoria: input.moratoria });
  const federal: FederalLoanInput[] = all.map((loan, i) => ({
    id: loan.id,
    name: loan.name,
    balance: grace.loans[i].balanceAtRepayment,
    interest_rate: loan.rate,
    era: eraFor(loan.disbursedOn),
    parentPlus: loan.parentPlus,
  }));
  const result = compareFederalPlans({
    loans: federal,
    borrower: { agi: input.salary.startingAnnual, householdSize: input.household.householdSize, dependents: input.household.dependents, filingStatus: input.household.filingStatus, incomeGrowthPct: input.salary.growthPct },
    start: utc(grace.repaymentStart),
  });
  const monthlyIncome = input.salary.startingAnnual / 12;
  const affordability = result.plans
    .filter((plan) => plan.eligible && plan.initialMonthlyPayment !== null)
    .map((plan) => ({
      plan: plan.name,
      monthlyPayment: plan.initialMonthlyPayment!,
      shareOfGrossIncome: monthlyIncome > 0 ? Math.round((plan.initialMonthlyPayment! / monthlyIncome) * 1000) / 10 : 0,
      leftAfterExpenses: input.monthlyExpenses === undefined ? null : Math.round((monthlyIncome - input.monthlyExpenses - plan.initialMonthlyPayment!) * 100) / 100,
    }));
  void now;
  return {
    ruleVersionId: result.ruleVersionId,
    grace,
    plans: result.plans,
    differences: result.differences,
    affordability,
    assumptions: [
      'Salary and living expenses are your own assumptions. Affordability compares the payment with gross (before-tax) income; "left after expenses" ignores tax.',
      'Future borrowing is treated as additional loans paid out on the dates you give, at the rates you give.',
      'Plans are computed with the same rules and engine as the Federal plans comparison.',
    ],
  };
}
