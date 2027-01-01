'use client';

// What a student will owe when EMIs start. Figures come from the server's grace-period projection (the moratorium).
// The server also returns US federal plan payments, which are not shown.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { fetchLoans, getApiErrorMessage } from '@/lib/api';
import { useFirstPayment } from '@/lib/first-payment';
import { usePreferences } from '@/lib/preferences';
import { planner, type PlannerResult } from '@/lib/modules';
import { formatMoney } from '@/lib/currency';
import { EmptyState } from '@/components/empty-state';
import { ErrorBox, Field, Loading, Notice, PageHeader, day } from '@/components/module-ui';

type Row = { name: string; principal: string; rate: string; subsidized: boolean; disbursedOn: string };
const blank = (): Row => ({ name: '', principal: '', rate: '', subsidized: false, disbursedOn: '' });

const PREPARE = [
  'Ask each lender for your balance, interest rate and first EMI date in writing.',
  'Check whether you qualify for an interest subsidy (PM Vidyalaxmi or CSIS) and claim it in time.',
  'Confirm your co-applicant’s and your own contact details with the lender.',
  'Set up auto-debit and work out a first-salary budget that includes the EMI.',
];
const ASSUMES = [
  'Interest is simple daily interest: amount x annual rate x days / 365, from the day each amount is paid out. Some lenders compound it, so ask yours.',
  'Loans marked as subsidised build no interest during the course or the moratorium.',
  'Interest you have not paid is added to what you owe.',
  'Fees and any payments you make while studying are not included.',
  'The first EMI date is an estimate. Your lender sets the real one.',
];

const inr = (v: number | null | undefined) => formatMoney(v, 'INR', 'en-IN', 0);

export default function PlannerPage() {
  const [graduation, setGraduation] = useState('');
  const [grace, setGrace] = useState('12');
  const [rows, setRows] = useState<Row[]>([blank()]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PlannerResult['grace'] | null>(null);
  const [filled, setFilled] = useState(false);
  const { userId } = usePreferences();
  const [, setFirstPayment] = useFirstPayment(userId);
  const [used, setUsed] = useState(false);
  // Loans already added are filled in, so nobody types them twice. Anything typed meanwhile is left alone.
  useEffect(() => {
    let active = true;
    fetchLoans()
      .then((loans) => {
        const rupee = loans.filter((l) => l.currency === 'INR').slice(0, 20);
        if (!active || rupee.length === 0) return;
        setRows((current) => (current.some((r) => r.principal || r.rate || r.disbursedOn) ? current : rupee.map((l) => ({ ...blank(), name: l.name, principal: String(l.balance), rate: String(l.interest_rate) }))));
        setFilled(true);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  const set = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResult(null);
    const months = Number(grace);
    if (!graduation) return setError('Enter the date your course ends.');
    if (grace === '' || !Number.isInteger(months) || months < 0 || months > 24) return setError('Moratorium must be a whole number of months from 0 to 24.');
    const bad = rows.findIndex((r) => !(Number(r.principal) > 0) || r.rate === '' || !(Number(r.rate) >= 0) || !r.disbursedOn);
    if (bad >= 0) return setError(`Loan ${bad + 1}: add the amount, interest rate and payout date.`);
    setRunning(true);
    try {
      const response = await planner.run({
        graduationDate: graduation,
        graceMonths: months,
        loans: rows.map((r, i) => ({ name: r.name || `Loan ${i + 1}`, principal: Number(r.principal), rate: Number(r.rate), subsidized: r.subsidized, disbursedOn: r.disbursedOn })),
        futureBorrowing: [],
        // Required by the API; only used for the plan payments this page does not show.
        salary: { startingAnnual: 0 },
        household: { householdSize: 1, dependents: 0, filingStatus: 'single' },
      });
      setResult(response.grace);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Before your first EMI">
        See what you could owe when your moratorium ends. {filled ? 'Your saved rupee loans are filled in: add the date each was paid out, and tick the subsidised ones.' : 'Include loans you have and loans you expect to take.'} Nothing you type here changes your saved loans.
      </PageHeader>
      <ErrorBox message={error} />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <form onSubmit={run} noValidate className="cp-card space-y-5 p-5 sm:p-6 lg:col-span-5" aria-label="Planner inputs">
          <Field id="grad" label="Course end date"><input id="grad" className="cp-input" type="date" value={graduation} onChange={(e) => setGraduation(e.target.value)} /></Field>
          <Field id="grace" label="Moratorium after the course (months)" hint="Often 6 to 12. Your sanction letter says."><input id="grace" className="cp-input" type="number" min="0" max="24" step="1" value={grace} onChange={(e) => setGrace(e.target.value)} aria-describedby="grace-hint" /></Field>
          {rows.map((r, i) => (
            <fieldset key={i} className="space-y-3 rounded-lg border border-[#e5e8ee] p-3">
              <legend className="px-1 text-sm font-semibold">{r.name || `Loan ${i + 1}`}</legend>
              <div className="grid grid-cols-2 gap-3">
                <Field id={`p-${i}`} label="Amount (₹)"><input id={`p-${i}`} className="cp-input font-mono" type="number" min="0.01" step="0.01" value={r.principal} onChange={(e) => set(i, { principal: e.target.value })} /></Field>
                <Field id={`r-${i}`} label="Interest rate (%)"><input id={`r-${i}`} className="cp-input font-mono" type="number" min="0" max="100" step="0.001" value={r.rate} onChange={(e) => set(i, { rate: e.target.value })} /></Field>
              </div>
              <Field id={`d-${i}`} label="Paid to your college on"><input id={`d-${i}`} className="cp-input" type="date" value={r.disbursedOn} onChange={(e) => set(i, { disbursedOn: e.target.value })} /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={r.subsidized} onChange={(e) => set(i, { subsidized: e.target.checked })} /> Interest subsidy covers this loan</label>
              {rows.length > 1 && <button type="button" className="cp-btn-secondary" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`Remove loan ${i + 1}`}>Remove</button>}
            </fieldset>
          ))}
          <button type="button" className="cp-btn-secondary" disabled={rows.length >= 20} onClick={() => setRows([...rows, blank()])}>Add another loan</button>
          <button type="submit" disabled={running} className="cp-btn-primary w-full">{running ? 'Working…' : 'Show what I will owe'}</button>
        </form>

        <div className="space-y-6 lg:col-span-7">
          {running ? <Loading label="Projecting your balance…" /> : result ? (
            <>
              <section className="cp-card space-y-3 p-5" aria-labelledby="grace-h" aria-live="polite">
                <h2 id="grace-h" className="font-head text-base font-semibold">When your EMIs start</h2>
                <p className="text-sm text-[#2b3140]">Moratorium ends <strong>{day(result.graceEnd)}</strong>. EMIs begin around then.</p>
                <dl className="grid grid-cols-3 gap-3 text-sm">
                  <div><dt className="text-xs text-[#55606e]">Borrowed</dt><dd className="font-mono font-semibold">{inr(result.totalPrincipal)}</dd></div>
                  <div><dt className="text-xs text-[#55606e]">Interest before EMIs</dt><dd className="font-mono font-semibold">{inr(result.totalInterest)}</dd></div>
                  <div><dt className="text-xs text-[#55606e]">You would owe</dt><dd className="font-mono font-semibold">{inr(result.totalAtRepayment)}</dd></div>
                </dl>
                <ul className="space-y-1 text-xs">{result.loans.map((l) => <li key={l.id}>{l.name}: {inr(l.principal)} + {inr(l.interestAccrued)} interest = {inr(l.balanceAtRepayment)}</li>)}</ul>
              </section>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="cp-btn-primary" onClick={() => { const d = new Date(`${result.graceEnd.slice(0, 10)}T12:00:00`); d.setDate(1); d.setMonth(d.getMonth() + 1); setFirstPayment(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); setUsed(true); }}>Use this start date in my plan</button>
                <p role="status" className="text-sm">{used && <>Saved. <Link href="/overview" className="font-semibold underline">See your plan</Link></>}</p>
              </div>
            </>
          ) : (
            <EmptyState id="planner-start" title="Your estimate will appear here"><p>Add your course end date and at least one loan.</p></EmptyState>
          )}
          <section className="cp-card p-5" aria-labelledby="prep-h">
            <h2 id="prep-h" className="font-head text-base font-semibold">Get ready for your first EMI</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{PREPARE.map((p) => <li key={p}>{p}</li>)}</ul>
          </section>
          <Notice><p className="font-medium">What this assumes</p><ul className="mt-1 list-disc space-y-1 pl-5">{ASSUMES.map((a) => <li key={a}>{a}</li>)}</ul></Notice>
        </div>
      </div>
    </main>
  );
}
