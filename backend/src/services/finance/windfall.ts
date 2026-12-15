import Decimal from 'decimal.js';
import { LoanInput, RepaymentSummary } from '../../types/finance';
import { calculateAccelerated, calculateBaseline, quantizeCurrency } from './repayment';

export type WindfallStrategy = 'highest-rate' | 'smallest-balance' | 'custom' | 'keep-cash';

export interface WindfallInput {
  loans: Array<{ id: string; name: string; balance: number; interest_rate: number; minimum_payment: number }>;
  amount: number;
  receivedInMonths: number; // 0 = now
  recurring?: { monthlyIncrease: number };
  custom?: Record<string, number>; // loan id -> amount
}

export interface WindfallOption {
  strategy: WindfallStrategy;
  label: string;
  applied: Array<{ loanId: string; name: string; amount: number }>;
  cashRetained: number;
  balancesAfter: Array<{ loanId: string; name: string; balance: number }>;
  payoffMonths: number | null;
  payoffDate: string | null;
  totalInterest: number | null;
  interestSavedVsBaseline: number | null;
  monthsSavedVsBaseline: number | null;
  warning?: string;
}

export interface WindfallResult {
  baseline: { payoffMonths: number | null; payoffDate: string | null; totalInterest: number | null };
  options: WindfallOption[];
  assumptions: string[];
}

const LABELS: Record<WindfallStrategy, string> = {
  'highest-rate': 'Highest interest rate first',
  'smallest-balance': 'Smallest balance first',
  custom: 'Your own split',
  'keep-cash': 'Keep it as cash',
};

const toEngine = (loans: WindfallInput['loans'], balances: Map<string, Decimal>): LoanInput[] =>
  loans.filter((loan) => (balances.get(loan.id) ?? new Decimal(0)).gt(0)).map((loan) => ({ id: loan.id, name: loan.name, balance: balances.get(loan.id)!, interest_rate: loan.interest_rate, minimum_payment: loan.minimum_payment }));

function afterMonths(loans: WindfallInput['loans'], months: number, now: Date) {
  const full = calculateBaseline(loans.map((l) => ({ ...l })), now);
  const balances = new Map<string, Decimal>(loans.map((l) => [l.id, new Decimal(l.balance)]));
  let interestBefore = new Decimal(0);
  if (months > 0 && full.is_amortizing) {
    const upTo = full.schedule.slice(0, months);
    for (const row of upTo) {
      interestBefore = interestBefore.plus(row.total_interest);
      for (const detail of row.loans_detail) balances.set(detail.loan_id, detail.closing_balance);
    }
    // loans already cleared before the windfall arrives keep a zero balance
    if (full.schedule.length < months) loans.forEach((l) => balances.set(l.id, new Decimal(0)));
  }
  return { balances, interestBefore, baselineFull: full };
}

export function allocate(strategy: WindfallStrategy, amount: number, loans: WindfallInput['loans'], balances: Map<string, Decimal>, custom?: Record<string, number>): { applied: Map<string, Decimal>; left: Decimal } {
  const applied = new Map<string, Decimal>();
  let left = new Decimal(amount);
  if (strategy === 'keep-cash') return { applied, left };
  if (strategy === 'custom') {
    for (const loan of loans) {
      const want = new Decimal(custom?.[loan.id] ?? 0);
      const take = Decimal.min(want, balances.get(loan.id) ?? 0, left);
      if (take.gt(0)) {
        applied.set(loan.id, take);
        left = left.minus(take);
      }
    }
    return { applied, left };
  }
  const order = [...loans].sort((a, b) =>
    strategy === 'highest-rate'
      ? b.interest_rate - a.interest_rate || (balances.get(a.id)!.minus(balances.get(b.id)!).toNumber())
      : balances.get(a.id)!.minus(balances.get(b.id)!).toNumber() || b.interest_rate - a.interest_rate,
  );
  for (const loan of order) {
    const bal = balances.get(loan.id) ?? new Decimal(0);
    if (left.lte(0)) break;
    if (bal.lte(0)) continue;
    const take = Decimal.min(left, bal);
    applied.set(loan.id, take);
    left = left.minus(take);
  }
  return { applied, left };
}

export function compareWindfall(input: WindfallInput, now: Date = new Date()): WindfallResult {
  const { balances: balancesAtReceipt, interestBefore, baselineFull } = afterMonths(input.loans, input.receivedInMonths, now);
  const startAfter = new Date(now.getTime());
  startAfter.setMonth(startAfter.getMonth() + input.receivedInMonths);
  const extra = new Decimal(input.recurring?.monthlyIncrease ?? 0);

  const run = (engineLoans: LoanInput[]): RepaymentSummary | null => {
    if (!engineLoans.length) return null;
    return extra.gt(0) ? calculateAccelerated(engineLoans, 'avalanche', extra, startAfter) : calculateBaseline(engineLoans, startAfter);
  };

  // The comparison point is "do nothing with the windfall", with any recurring increase applied the same way.
  const baseEngine = toEngine(input.loans, balancesAtReceipt);
  const baseAfter = run(baseEngine);
  const total = (after: RepaymentSummary | null) => (after === null ? interestBefore : after.is_amortizing ? interestBefore.plus(after.total_interest_paid ?? 0) : null);
  const months = (after: RepaymentSummary | null) => (after === null ? input.receivedInMonths : after.is_amortizing ? input.receivedInMonths + (after.payoff_months ?? 0) : null);
  const dateOf = (after: RepaymentSummary | null) => (after === null ? null : after.is_amortizing ? after.estimated_debt_free_date ?? null : null);
  const baseInterest = baselineFull.is_amortizing && !extra.gt(0) ? total(baseAfter) : total(baseAfter);
  const baseMonths = months(baseAfter);

  const strategies: WindfallStrategy[] = ['highest-rate', 'smallest-balance', ...(input.custom ? (['custom'] as const) : []), 'keep-cash'];
  const options = strategies.map((strategy): WindfallOption => {
    const { applied, left } = allocate(strategy, input.amount, input.loans, balancesAtReceipt, input.custom);
    const adjusted = new Map(balancesAtReceipt);
    applied.forEach((value, id) => adjusted.set(id, adjusted.get(id)!.minus(value)));
    const after = run(toEngine(input.loans, adjusted));
    const interest = total(after);
    const mo = months(after);
    const warning = after && !after.is_amortizing ? after.warning_message : undefined;
    return {
      strategy,
      label: LABELS[strategy],
      applied: [...applied.entries()].map(([loanId, value]) => ({ loanId, name: input.loans.find((l) => l.id === loanId)!.name, amount: quantizeCurrency(value).toNumber() })),
      cashRetained: strategy === 'keep-cash' ? input.amount : quantizeCurrency(left).toNumber(),
      balancesAfter: input.loans.map((l) => ({ loanId: l.id, name: l.name, balance: quantizeCurrency(adjusted.get(l.id) ?? new Decimal(0)).toNumber() })),
      payoffMonths: mo,
      payoffDate: dateOf(after),
      totalInterest: interest === null ? null : quantizeCurrency(interest).toNumber(),
      interestSavedVsBaseline: interest === null || baseInterest === null ? null : quantizeCurrency(baseInterest.minus(interest)).toNumber(),
      monthsSavedVsBaseline: mo === null || baseMonths === null ? null : baseMonths - mo,
      warning,
    };
  });

  return {
    baseline: {
      payoffMonths: baseMonths,
      payoffDate: dateOf(baseAfter),
      totalInterest: baseInterest === null ? null : quantizeCurrency(baseInterest).toNumber(),
    },
    options,
    assumptions: [
      'The lump sum is applied to the principal of the loans each option names, on the date you give, and minimum payments continue unchanged.',
      'Loan servicers and plans can apply extra payments differently (for example to interest or across loans first). Payment-application rules and any restrictions were not verified here, so confirm with each servicer.',
      'A loan paid off by the lump sum stops needing its monthly payment, so that payment is no longer made.',
      input.recurring?.monthlyIncrease ? `A recurring extra of ${input.recurring.monthlyIncrease} a month is added to every option, applied highest rate first.` : 'No recurring increase is included.',
      'Keeping the money as cash leaves your loans as they are. The cash itself is not invested or earning anything in this comparison.',
    ],
  };
}
