'use client';

import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '@/lib/api';
import { planner, type Filing, type GraceLoanInput, type PlannerInput, type PlannerResult, type SavedPlan } from '@/lib/modules';
import { EmptyState } from '@/components/empty-state';
import { ErrorBox, Field, Loading, Notice, PageHeader, PlanCards, RuleFootnote, SaveBar, day, usd } from '@/components/module-ui';

type Row = { name: string; principal: string; rate: string; subsidized: boolean; disbursedOn: string };
const blank = (): Row => ({ name: '', principal: '', rate: '', subsidized: false, disbursedOn: '' });
const FILING: Array<{ value: Filing; label: string }> = [
  { value: 'single', label: 'Single' },
  { value: 'married-joint', label: 'Married, filing jointly' },
  { value: 'married-separate', label: 'Married, filing separately' },
  { value: 'head-of-household', label: 'Head of household' },
];

function LoanRows({ title, rows, setRows, prefix }: { title: string; rows: Row[]; setRows: (r: Row[]) => void; prefix: string }) {
  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <fieldset className="space-y-3">
      <legend className="font-head text-base font-semibold">{title}</legend>
      {rows.map((r, i) => (
        <div key={i} className="space-y-3 rounded-lg border border-[#e5e8ee] p-3">
          <Field id={`${prefix}-name-${i}`} label="Name"><input id={`${prefix}-name-${i}`} className="cp-input" maxLength={100} value={r.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="For example: Year 3 loan" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id={`${prefix}-p-${i}`} label="Amount borrowed"><input id={`${prefix}-p-${i}`} className="cp-input font-mono" type="number" min="0.01" step="0.01" value={r.principal} onChange={(e) => set(i, { principal: e.target.value })} /></Field>
            <Field id={`${prefix}-r-${i}`} label="Interest rate (%)"><input id={`${prefix}-r-${i}`} className="cp-input font-mono" type="number" min="0" max="100" step="0.001" value={r.rate} onChange={(e) => set(i, { rate: e.target.value })} /></Field>
          </div>
          <Field id={`${prefix}-d-${i}`} label="Paid out to your school on"><input id={`${prefix}-d-${i}`} className="cp-input" type="date" value={r.disbursedOn} onChange={(e) => set(i, { disbursedOn: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={r.subsidized} onChange={(e) => set(i, { subsidized: e.target.checked })} /> Subsidized (the government covers interest while you study)</label>
          <button type="button" className="cp-btn-secondary" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`Remove ${title.toLowerCase()} row ${i + 1}`}>Remove</button>
        </div>
      ))}
      <button type="button" className="cp-btn-secondary" onClick={() => setRows([...rows, blank()])}>Add a loan</button>
    </fieldset>
  );
}

export default function PlannerPage() {
  const [graduation, setGraduation] = useState('');
  const [current, setCurrent] = useState<Row[]>([]);
  const [future, setFuture] = useState<Row[]>([]);
  const [salary, setSalary] = useState('');
  const [growth, setGrowth] = useState('0');
  const [expenses, setExpenses] = useState('');
  const [household, setHousehold] = useState('1');
  const [dependents, setDependents] = useState('0');
  const [filing, setFiling] = useState<Filing>('single');
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<PlannerResult | null>(null);
  const [saved, setSaved] = useState<SavedPlan[]>([]);

  const refresh = () => planner.list().then(setSaved).catch((e: unknown) => setError(getApiErrorMessage(e)));
  useEffect(() => { refresh(); }, []);

  const convert = (rows: Row[], label: string): GraceLoanInput[] | null => {
    const out: GraceLoanInput[] = [];
    for (const [i, r] of rows.entries()) {
      const principal = Number(r.principal), rate = Number(r.rate);
      if (!r.name.trim() || !(principal > 0) || r.rate === '' || !(rate >= 0) || !r.disbursedOn) { setError(`${label}, row ${i + 1}: add a name, amount, interest rate and payout date.`); return null; }
      out.push({ name: r.name.trim(), principal, rate, subsidized: r.subsidized, disbursedOn: r.disbursedOn });
    }
    return out;
  };

  const build = (): PlannerInput | null => {
    if (!graduation) { setError('Enter your expected graduation date.'); return null; }
    const loans = convert(current, 'Loans you already have'); if (!loans) return null;
    const futureBorrowing = convert(future, 'Loans you expect to take'); if (!futureBorrowing) return null;
    if (loans.length + futureBorrowing.length === 0) { setError('Add at least one loan you have or expect to take.'); return null; }
    const pay = Number(salary);
    if (salary === '' || !(pay >= 0)) { setError('Enter your expected starting salary (0 or more).'); return null; }
    const input: PlannerInput = { graduationDate: graduation, loans, futureBorrowing, salary: { startingAnnual: pay, growthPct: Number(growth) || 0 }, household: { householdSize: Math.max(1, Math.floor(Number(household)) || 1), dependents: Math.max(0, Math.floor(Number(dependents)) || 0), filingStatus: filing } };
    if (expenses !== '' && Number(expenses) >= 0) input.monthlyExpenses = Number(expenses);
    return input;
  };

  const run = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setMessage('');
    const input = build(); if (!input) return;
    setRunning(true);
    try { setResult(await planner.run(input)); } catch (err) { setResult(null); setError(getApiErrorMessage(err)); } finally { setRunning(false); }
  };
  const save = async (name: string) => {
    const input = build(); if (!input) return;
    setSaving(true); setError('');
    try { await planner.save(name, input); setMessage(`Saved “${name}”.`); await refresh(); } catch (err) { setError(getApiErrorMessage(err)); } finally { setSaving(false); }
  };
  const remove = async (id: string) => { try { await planner.remove(id); await refresh(); } catch (err) { setError(getApiErrorMessage(err)); } };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Before you graduate">
        Estimate what you will owe when repayment starts, after the grace period, and what each federal plan could ask for on your expected salary. Your loans here are what-ifs: nothing is added to your loan list.
      </PageHeader>
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form onSubmit={run} className="cp-card space-y-6 p-5 sm:p-6 lg:col-span-5" aria-label="Planner inputs">
          <Field id="grad" label="Expected graduation date"><input id="grad" className="cp-input" type="date" required value={graduation} onChange={(e) => setGraduation(e.target.value)} /></Field>
          <LoanRows title="Loans you already have" rows={current} setRows={setCurrent} prefix="cur" />
          <LoanRows title="Loans you expect to take" rows={future} setRows={setFuture} prefix="fut" />
          <fieldset className="space-y-3">
            <legend className="font-head text-base font-semibold">After graduation</legend>
            <Field id="salary" label="Expected starting salary (per year, USD)"><input id="salary" className="cp-input font-mono" type="number" min="0" step="1" required value={salary} onChange={(e) => setSalary(e.target.value)} /></Field>
            <Field id="pgrowth" label="Expected raise per year (%)"><input id="pgrowth" className="cp-input" type="number" min="-10" max="20" step="0.1" value={growth} onChange={(e) => setGrowth(e.target.value)} /></Field>
            <Field id="expenses" label="Monthly living costs (optional)" hint="Used only to show what is left after a payment."><input id="expenses" className="cp-input" type="number" min="0" step="1" value={expenses} onChange={(e) => setExpenses(e.target.value)} aria-describedby="expenses-hint" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="phh" label="Household size"><input id="phh" className="cp-input" type="number" min="1" max="20" step="1" value={household} onChange={(e) => setHousehold(e.target.value)} /></Field>
              <Field id="pdep" label="Dependents"><input id="pdep" className="cp-input" type="number" min="0" max="20" step="1" value={dependents} onChange={(e) => setDependents(e.target.value)} /></Field>
            </div>
            <Field id="pfiling" label="Tax filing status"><select id="pfiling" className="cp-input" value={filing} onChange={(e) => setFiling(e.target.value as Filing)}>{FILING.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>
          </fieldset>
          <button type="submit" disabled={running} className="cp-btn-primary w-full">{running ? 'Planning…' : 'Plan my repayment'}</button>
        </form>

        <div className="space-y-6 lg:col-span-7">
          {running ? <Loading label="Projecting your balance…" /> : result ? (
            <>
              <section className="cp-card space-y-3 p-5" aria-labelledby="grace-h">
                <h2 id="grace-h" className="font-head text-base font-semibold">When repayment starts</h2>
                <p className="text-sm text-[#2b3140]">Grace period ends <strong>{day(result.grace.graceEnd)}</strong>. Your first payment is estimated for <strong>{day(result.grace.repaymentStart)}</strong>; your servicer sets the real date.</p>
                <dl className="grid grid-cols-3 gap-3 text-sm">
                  <div><dt className="text-xs text-[#55606e]">Borrowed</dt><dd className="font-mono font-semibold">{usd(result.grace.totalPrincipal)}</dd></div>
                  <div><dt className="text-xs text-[#55606e]">Interest added before payments</dt><dd className="font-mono font-semibold">{usd(result.grace.totalInterest)}</dd></div>
                  <div><dt className="text-xs text-[#55606e]">You would owe</dt><dd className="font-mono font-semibold">{usd(result.grace.totalAtRepayment)}</dd></div>
                </dl>
                <details className="text-xs"><summary className="cursor-pointer font-medium">By loan</summary>
                  <ul className="mt-2 space-y-1">{result.grace.loans.map((l) => <li key={l.id}>{l.name}: {usd(l.principal)} + {usd(l.interestAccrued)} interest = {usd(l.balanceAtRepayment)}</li>)}</ul>
                </details>
              </section>
              <section className="cp-card p-5" aria-labelledby="afford-h">
                <h2 id="afford-h" className="font-head text-base font-semibold">What a payment would be on your salary</h2>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <caption className="sr-only">Monthly payment by plan, as a share of income</caption>
                    <thead><tr className="text-left text-xs text-[#55606e]"><th scope="col" className="py-2 pr-3 font-medium">Plan</th><th scope="col" className="py-2 pr-3 font-medium">Per month</th><th scope="col" className="py-2 pr-3 font-medium">Share of pay</th><th scope="col" className="py-2 font-medium">Left after costs</th></tr></thead>
                    <tbody>{result.affordability.map((a) => (<tr key={a.plan} className="border-t border-[#eef0ec]"><th scope="row" className="py-2 pr-3 text-left font-normal">{a.plan}</th><td className="py-2 pr-3 font-mono">{usd(a.monthlyPayment)}</td><td className="py-2 pr-3 font-mono">{a.shareOfGrossIncome}%</td><td className="py-2 font-mono">{a.leftAfterExpenses === null ? 'n/a' : usd(a.leftAfterExpenses)}</td></tr>))}</tbody>
                  </table>
                </div>
              </section>
              <PlanCards plans={result.plans} differences={result.differences} />
              <Notice><p className="font-medium">What this assumes</p><ul className="mt-1 list-disc space-y-1 pl-5">{[...result.grace.assumptions, ...result.assumptions].map((a) => <li key={a}>{a}</li>)}</ul></Notice>
              <RuleFootnote rules={result.rules} />
              <SaveBar onSave={save} saving={saving} label="Save this plan as" />
            </>
          ) : (
            <EmptyState id="planner-start" title="Your plan will appear here"><p>Add your expected graduation date and the loans you have or expect to take. ClearPath shows what you would owe when repayment starts and what each plan could cost on your expected salary.</p><p className="text-sm text-[#55606e]">Nothing here is saved or added to your loans unless you choose to save it.</p></EmptyState>
          )}
        </div>
      </div>

      {saved.length > 0 && (
        <section className="cp-card p-5" aria-labelledby="saved-plans">
          <h2 id="saved-plans" className="font-head text-base font-semibold">Saved plans</h2>
          <ul className="mt-3 divide-y divide-[#eef0ec]">
            {saved.map((s) => (
              <li key={s._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div><p className="text-sm font-medium">{s.name}</p><p className="text-xs text-[#55606e]">{day(s.createdAt)}{s.usesCurrentRules === false ? ' · made under earlier rules' : ''}</p></div>
                <div className="flex gap-2">
                  <button type="button" className="cp-btn-secondary" onClick={() => { setResult(s.results); setMessage(s.usesCurrentRules === false ? 'This saved plan used earlier rules and has not been recalculated.' : ''); }}>Open</button>
                  <button type="button" className="cp-btn-secondary" onClick={() => remove(s._id)} aria-label={`Delete ${s.name}`}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
