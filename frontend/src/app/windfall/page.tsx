'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchLoans, getApiErrorMessage, type LoanRecord } from '@/lib/api';
import { windfall, type SavedScenario, type WindfallInput, type WindfallResult } from '@/lib/modules';
import { EmptyState } from '@/components/empty-state';
import { ErrorBox, Field, Loading, Notice, PageHeader, SaveBar, day, usd, years } from '@/components/module-ui';

export default function WindfallPage() {
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [amount, setAmount] = useState('');
  const [months, setMonths] = useState('0');
  const [recurring, setRecurring] = useState('0');
  const [useCustom, setUseCustom] = useState(false);
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<WindfallResult | null>(null);
  const [saved, setSaved] = useState<SavedScenario[]>([]);

  const refresh = () => windfall.list().then(setSaved).catch((e: unknown) => setError(getApiErrorMessage(e)));
  useEffect(() => {
    let active = true;
    Promise.all([fetchLoans(), windfall.list().catch((e: unknown) => { setError(getApiErrorMessage(e)); return [] as SavedScenario[]; })])
      .then(([l, s]) => { if (active) { setLoans(l); setSaved(s); } })
      .catch((e: unknown) => active && setError(getApiErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const currencies = new Set(loans.map((l) => l.currency ?? 'USD'));
  const mixed = currencies.size > 1;
  const cur = [...currencies][0] ?? 'USD';
  const money = (v: number | null) => (v === null ? 'n/a' : new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }).format(v));

  const build = (): WindfallInput | null => {
    const a = Number(amount), m = Number(months), r = Number(recurring);
    if (!(a > 0) || !Number.isFinite(a)) { setError('Enter the amount you are receiving (more than 0).'); return null; }
    if (!Number.isInteger(m) || m < 0 || m > 120) { setError('“When” must be a whole number of months from 0 to 120.'); return null; }
    if (!(r >= 0)) { setError('The extra monthly amount cannot be negative.'); return null; }
    const input: WindfallInput = { amount: a, receivedInMonths: m };
    if (r > 0) input.recurring = { monthlyIncrease: r };
    if (useCustom) {
      const entries = Object.entries(custom).filter(([, v]) => Number(v) > 0).map(([id, v]) => [id, Number(v)] as const);
      if (!entries.length) { setError('Enter an amount for at least one loan, or turn off your own split.'); return null; }
      if (entries.reduce((s, [, v]) => s + v, 0) > a + 0.005) { setError('Your split adds up to more than the amount you are receiving.'); return null; }
      input.custom = Object.fromEntries(entries);
    }
    return input;
  };

  const run = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setMessage('');
    const input = build(); if (!input) return;
    setRunning(true);
    try { setResult(await windfall.run(input)); } catch (err) { setResult(null); setError(getApiErrorMessage(err)); } finally { setRunning(false); }
  };
  const save = async (name: string) => {
    const input = build(); if (!input) return;
    setSaving(true); setError('');
    try { await windfall.save(name, input); setMessage(`Saved “${name}”.`); await refresh(); } catch (err) { setError(getApiErrorMessage(err)); } finally { setSaving(false); }
  };
  const remove = async (id: string) => { try { await windfall.remove(id); await refresh(); } catch (err) { setError(getApiErrorMessage(err)); } };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Windfall helper">
        Got a bonus, tax refund or gift? Compare putting it toward your loans in different ways with keeping it, using your own loans and current balances.
      </PageHeader>
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}

      {loading ? <Loading label="Loading your loans…" /> : loans.length === 0 ? (
        <EmptyState id="windfall-empty" title="Add your loans to see what a windfall could do" actions={<Link href="/loans#add-loan" className="cp-btn-primary">Add a loan</Link>}>
          <p>ClearPath needs your loans to show where extra money would help most. It never invents balances.</p>
        </EmptyState>
      ) : mixed ? (
        <Notice tone="warn">Your loans use more than one currency, and ClearPath does not convert currencies, so it cannot compare a windfall across them.</Notice>
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <form onSubmit={run} className="cp-card space-y-5 p-5 sm:p-6 lg:col-span-4" aria-label="Windfall inputs">
            <Field id="wf-amount" label={`Amount you are receiving (${cur})`}><input id="wf-amount" className="cp-input font-mono" type="number" min="0.01" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
            <Field id="wf-months" label="When do you get it? (months from now)" hint="0 means now."><input id="wf-months" className="cp-input" type="number" min="0" max="120" step="1" value={months} onChange={(e) => setMonths(e.target.value)} aria-describedby="wf-months-hint" /></Field>
            <Field id="wf-recurring" label="Extra you could add each month (optional)" hint="Paid to the highest-rate loan on top of your minimums."><input id="wf-recurring" className="cp-input" type="number" min="0" step="1" value={recurring} onChange={(e) => setRecurring(e.target.value)} aria-describedby="wf-recurring-hint" /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={useCustom} onChange={(e) => setUseCustom(e.target.checked)} /> Choose my own split</label>
            {useCustom && (
              <div className="space-y-3">
                {loans.map((l) => (
                  <Field key={l._id} id={`wf-c-${l._id}`} label={`${l.name} (balance ${money(l.balance)})`}>
                    <input id={`wf-c-${l._id}`} className="cp-input font-mono" type="number" min="0" step="0.01" value={custom[l._id] ?? ''} onChange={(e) => setCustom({ ...custom, [l._id]: e.target.value })} />
                  </Field>
                ))}
              </div>
            )}
            <button type="submit" disabled={running} className="cp-btn-primary w-full">{running ? 'Comparing…' : 'Compare options'}</button>
          </form>

          <div className="space-y-6 lg:col-span-8">
            {running ? <Loading label="Comparing options…" /> : result ? (
              <>
                <p className="text-sm text-[#2b3140]">Keeping your current payments, you would finish in <strong>{years(result.baseline.payoffMonths)}</strong> and pay <strong>{money(result.baseline.totalInterest)}</strong> in interest.</p>
                <div className="grid gap-4 md:grid-cols-2">
                  {result.options.map((o) => (
                    <article key={o.strategy} className="cp-card p-5">
                      <h2 className="font-head text-base font-semibold">{o.label}</h2>
                      {o.warning && <p className="mt-2 text-sm text-[#6b4300]">{o.warning}</p>}
                      <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                        <div><dt className="text-xs text-[#55606e]">Finish in</dt><dd className="font-mono font-semibold">{years(o.payoffMonths)}</dd></div>
                        <div><dt className="text-xs text-[#55606e]">Interest</dt><dd className="font-mono font-semibold">{money(o.totalInterest)}</dd></div>
                        <div><dt className="text-xs text-[#55606e]">Interest compared with now</dt><dd className="font-mono font-semibold">{o.interestSavedVsBaseline === null ? 'n/a' : o.interestSavedVsBaseline >= 0 ? `${money(o.interestSavedVsBaseline)} less` : `${money(-o.interestSavedVsBaseline)} more`}</dd></div>
                        <div><dt className="text-xs text-[#55606e]">Time compared with now</dt><dd className="font-mono font-semibold">{o.monthsSavedVsBaseline === null ? 'n/a' : `${o.monthsSavedVsBaseline} ${Math.abs(o.monthsSavedVsBaseline) === 1 ? 'month' : 'months'} sooner`}</dd></div>
                        <div className="col-span-2"><dt className="text-xs text-[#55606e]">Kept as cash</dt><dd className="font-mono font-semibold">{money(o.cashRetained)}</dd></div>
                      </dl>
                      {o.applied.length > 0 && <ul className="mt-3 list-disc pl-5 text-xs text-[#2b3140]">{o.applied.map((a) => <li key={a.loanId}>{money(a.amount)} to {a.name}</li>)}</ul>}
                    </article>
                  ))}
                </div>
                <Notice>
                  <p className="font-medium">What this assumes</p>
                  <ul className="mt-1 list-disc space-y-1 pl-5">{result.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
                  <p className="mt-2">This compares what could happen with the figures you entered. It is not a promise of savings, and it is not advice on whether to pay debt or keep cash.</p>
                </Notice>
                <SaveBar onSave={save} saving={saving} label="Save this scenario as" />
              </>
            ) : (
              <EmptyState id="windfall-start" title="Your comparison will appear here"><p>Enter the amount and when you get it. You will see how each way of using it changes your payoff date and interest, side by side.</p></EmptyState>
            )}
          </div>
        </div>
      )}

      {saved.length > 0 && (
        <section className="cp-card p-5" aria-labelledby="saved-windfall">
          <h2 id="saved-windfall" className="font-head text-base font-semibold">Saved scenarios</h2>
          <ul className="mt-3 divide-y divide-[#eef0ec]">
            {saved.map((s) => (
              <li key={s._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div><p className="text-sm font-medium">{s.name}</p><p className="text-xs text-[#55606e]">{usd(s.inputs.amount)} · {day(s.createdAt)}</p></div>
                <div className="flex gap-2">
                  <button type="button" className="cp-btn-secondary" onClick={() => setResult(s.results)}>Open</button>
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
