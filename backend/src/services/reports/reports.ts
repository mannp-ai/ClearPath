import { Pdf } from './pdf';

type Json = Record<string, unknown>;
const num = (v: unknown): number | null => { const n = Number(v); return v === null || v === undefined || v === '' || !Number.isFinite(n) ? null : n; };
const money = (v: unknown, currency = 'USD') => { const n = num(v); return n === null ? 'n/a' : new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: currency === 'USD' ? 'symbol' : 'code' }).format(n); };
const months = (v: unknown) => { const n = num(v); return n === null ? 'n/a' : n < 12 ? `${n} months` : `${Math.floor(n / 12)} yr ${n % 12} mo`; };
const stamp = () => new Date().toISOString().slice(0, 10);

const DISCLAIMER = 'ClearPath produces estimates from the figures you entered. It is not a lender, a servicer or financial, legal or tax advice, and it cannot guarantee any outcome. Confirm your plan, payment and eligibility with your loan servicer or the Department of Education.';

export interface ScenarioLike { name: string; strategy: string; extraPayment: number; loanSnapshot?: unknown; results?: unknown; createdAt?: Date }

export function repaymentReport(scenario: ScenarioLike, owner: string): Buffer {
  const pdf = new Pdf();
  const r = (scenario.results ?? {}) as Json;
  const loans = (Array.isArray(scenario.loanSnapshot) ? scenario.loanSnapshot : []) as Json[];
  const currency = typeof loans[0]?.currency === 'string' ? (loans[0].currency as string) : 'USD';
  pdf.title('Your repayment plan');
  pdf.muted(`Prepared for ${owner} on ${stamp()}. Saved plan: ${scenario.name}.`);

  pdf.heading('Your loans');
  pdf.table(['Loan', 'Type', 'Balance', 'Rate', 'Minimum / month'], loans.map((l) => [String(l.name ?? ''), String(l.type ?? ''), money(l.balance, currency), `${num(l.interest_rate) ?? 'n/a'}%`, money(l.minimum_payment, currency)]), [0, 0.34, 0.5, 0.67, 0.8]);
  pdf.para(`Total owed: ${money(r.total_debt, currency)}. Total minimum payments: ${money(r.total_minimum_payment, currency)} a month. Extra payment modelled: ${money(scenario.extraPayment, currency)} a month.`);

  pdf.heading('How the strategies compare');
  const rows = (['baseline', 'avalanche', 'snowball'] as const).map((k) => {
    const s = (r[k] ?? {}) as Json;
    const label = k === 'baseline' ? 'Minimum payments only' : k === 'avalanche' ? 'Avalanche (highest rate first)' : 'Snowball (smallest balance first)';
    return s.is_amortizing === false ? [label, 'Payments do not cover the interest', '', ''] : [label, `${String(s.estimated_debt_free_date ?? 'n/a')} (${months(s.payoff_months)})`, money(s.total_interest_paid, currency), money(s.total_amount_repaid, currency)];
  });
  pdf.table(['Strategy', 'Debt-free', 'Interest paid', 'Total repaid'], rows, [0, 0.38, 0.66, 0.83]);
  pdf.para(`The plan you saved follows the ${scenario.strategy} strategy.`);

  pdf.heading('What this assumes');
  pdf.bullets(['Interest accrues monthly at each loan\'s annual rate divided by 12, and your payments are applied exactly as modelled.', 'Rates stay fixed and you make every payment on time.', 'Balances and rates are the ones you entered when you saved this plan, not live figures from your servicer.']);
  pdf.heading('Important');
  pdf.para(DISCLAIMER, 9);
  return pdf.build('ClearPath - estimates only');
}

export interface AnalysisLike { name: string; ruleVersionId: string; results?: unknown }

export function federalReport(analysis: AnalysisLike, owner: string): Buffer {
  const pdf = new Pdf();
  const r = (analysis.results ?? {}) as Json;
  const plans = (Array.isArray(r.plans) ? r.plans : []) as Json[];
  const rules = (r.rules ?? {}) as Json;
  pdf.title('Federal repayment plan comparison');
  pdf.muted(`Prepared for ${owner} on ${stamp()}. Saved comparison: ${analysis.name}. Rule set: ${String(rules.label ?? analysis.ruleVersionId)} (last reviewed ${String(rules.lastReviewed ?? 'n/a')}).`);

  pdf.heading('Plans compared');
  pdf.table(['Plan', 'Per month', 'Time', 'You pay', 'Forgiven'], plans.filter((p) => p.eligible).map((p) => {
    const first = num(p.initialMonthlyPayment), last = num(p.finalMonthlyPayment);
    return [String(p.name), first === null ? 'n/a' : `${money(first)}${last !== null && last !== first ? ` -> ${money(last)}` : ''}`, months(p.payoffMonths), money(p.totalPaid), num(p.forgiven) ? money(p.forgiven) : '-'];
  }), [0, 0.34, 0.56, 0.72, 0.87]);
  const skipped = plans.filter((p) => !p.eligible);
  if (skipped.length) pdf.bullets(skipped.map((p) => `${String(p.name)}: ${String(p.eligibility)}`));

  pdf.heading('How each plan works');
  for (const p of plans.filter((p) => p.eligible)) {
    pdf.para(`${String(p.name)} (${String(p.verification)}): ${String(p.explanation)}`, 9.5);
    pdf.bullets(((p.assumptions ?? []) as string[]).slice(0, 6), 9);
  }

  const sources = (Array.isArray(rules.sources) ? rules.sources : []) as Json[];
  if (sources.length) { pdf.heading('Sources'); pdf.bullets(sources.map((s) => `${String(s.label)}: ${String(s.url)}`), 8.5); }
  const unresolved = (Array.isArray(rules.unresolved) ? rules.unresolved : []) as string[];
  if (unresolved.length) { pdf.heading('Not verified'); pdf.para('These rules could not be read from an official source, so they are flagged rather than relied on:', 9.5); pdf.bullets(unresolved, 9); }
  pdf.heading('Important');
  pdf.para(DISCLAIMER, 9);
  return pdf.build('ClearPath - estimates only');
}
