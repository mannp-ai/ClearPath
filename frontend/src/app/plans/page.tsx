'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { deleteScenario, fetchScenarios, getApiErrorMessage, type ScenarioRecord } from '@/lib/api';
import { federal, savedPlans, type CompareRow, type SavedRow } from '@/lib/modules';
import { EmptyState } from '@/components/empty-state';
import { RemindersPanel } from '@/components/reminders-panel';
import { formatMoney } from '@/lib/currency';
import { usePreferences } from '@/lib/preferences';
import { STRATEGY_NAMES } from '@/lib/strategy';
import { ErrorBox, Loading, Notice, PageHeader, day, years } from '@/components/module-ui';

export default function PlansPage() {
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [analyses, setAnalyses] = useState<SavedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [rows, setRows] = useState<CompareRow[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [tab, setTab] = useState(() => (typeof window === 'undefined' ? '' : window.location.hash.slice(1)) || 'repayment-plans');

  const { locale } = usePreferences();
  // Each saved plan is shown in the currency its loans were saved with (older ones are USD).
  const money = (id: string, v: number | null) => formatMoney(v, scenarios.find((s) => s._id === id)?.loanSnapshot?.[0]?.currency ?? 'USD', locale, 2);

  useEffect(() => {
    let active = true;
    fetchScenarios()
      .then((s) => active && setScenarios(s))
      .catch((e: unknown) => active && setError(getApiErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    federal.list().then((a) => active && setAnalyses(a)).catch((e: unknown) => active && setError(getApiErrorMessage(e)));
    return () => { active = false; };
  }, []);

  const guarded = async (key: string, fn: () => Promise<void>) => {
    setBusy(key); setError(''); setMessage('');
    try { await fn(); } catch (e) { setError(getApiErrorMessage(e)); } finally { setBusy(''); }
  };

  const toggle = (id: string) => { setRows(null); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 4 ? [...p, id] : p)); };
  const compare = () => guarded('compare', async () => { const r = await savedPlans.compare(picked); setRows(r.rows); setNotice(r.notice); });
  const removeScenario = (s: ScenarioRecord) => guarded(`del-${s._id}`, async () => {
    if (!window.confirm(`Delete “${s.name}”?`)) return;
    await deleteScenario(s._id);
    setScenarios((list) => list.filter((x) => x._id !== s._id)); setPicked((p) => p.filter((x) => x !== s._id)); setRows(null);
    setMessage('Plan deleted.');
  });
  const removeAnalysis = (a: SavedRow) => guarded(`del-${a._id}`, async () => {
    if (!window.confirm(`Delete “${a.name}”?`)) return;
    await federal.remove(a._id);
    setAnalyses((list) => list.filter((x) => x._id !== a._id));
    setMessage('Comparison deleted.');
  });

  const nav = [['repayment-plans', 'Repayment plans'], ...(analyses.length ? [['federal-saved', 'Federal comparisons']] : []), ['reminders', 'Reminders and alerts']];

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Saved and reminders">Your saved plans and comparisons, and the dates you want to be reminded of.</PageHeader>
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}

      {loading ? <Loading label="Loading your plans…" /> : (
        <>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">{nav.map(([id, label]) => (<button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={tab === id ? 'cp-btn-primary' : 'cp-btn-secondary'}>{label}</button>))}</div>

                      <section id="repayment-plans" hidden={tab !== 'repayment-plans'} aria-labelledby="rp-h" className="scroll-mt-20 space-y-4">
              <h2 id="rp-h" className="font-head text-xl font-semibold">Repayment plans</h2>
              {scenarios.length === 0 ? (
                <EmptyState id="rp-empty" title="No saved plans yet" actions={<Link href="/repayment" className="cp-btn-primary">Open My plan</Link>}>
                  <p>Work out a plan on My plan, name it and save it. It will be kept here, so you can compare it with other plans later.</p>
                </EmptyState>
              ) : (
                <>
                  <ul className="cp-card divide-y divide-[#eef0ec]">
                    {scenarios.map((s) => (
                      <li key={s._id} className="flex flex-wrap items-center gap-3 p-4">
                        <input type="checkbox" className="h-6 w-6" checked={picked.includes(s._id)} onChange={() => toggle(s._id)} disabled={!picked.includes(s._id) && picked.length >= 4} aria-label={`Compare ${s.name}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold">{s.name}</p>
                          <p className="text-xs text-[#55606e]">{STRATEGY_NAMES[s.strategy] ?? s.strategy} · {s.loanSnapshot?.length ?? 0} {s.loanSnapshot?.length === 1 ? 'loan' : 'loans'} · {money(s._id, s.extraPayment)} a month extra</p>
                        </div>
                        <div className="flex gap-2">
                          <button type="button" className="cp-btn-secondary" disabled={!!busy} onClick={() => guarded(`pdf-${s._id}`, () => savedPlans.download('scenarios', s._id))}>{busy === `pdf-${s._id}` ? 'Preparing…' : 'Download PDF'}</button>
                          <button type="button" className="cp-btn-secondary" disabled={!!busy} onClick={() => removeScenario(s)} aria-label={`Delete ${s.name}`}>Delete</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                                      <div className="flex flex-wrap items-center gap-3">
                      <button type="button" className="cp-btn-primary" disabled={picked.length < 2 || !!busy} onClick={compare}>{busy === 'compare' ? 'Comparing…' : 'Compare selected'}</button>
                      <p className="text-sm text-[#55606e]">{picked.length < 2 ? 'Tick two to four plans to compare them.' : `${picked.length} selected`}</p>
                    </div>
                  {rows && (
                    <div className="cp-card overflow-x-auto p-2 sm:p-4">
                      <p className="px-3 py-2 text-xs text-[#55606e] sm:hidden">Swipe sideways to see every column.</p>
                      {notice && <p className="mb-3 rounded-lg border border-[#f2d58a] bg-[#fffbeb] p-3 text-sm text-[#6b4300]">{notice}</p>}
                      <table className="w-full min-w-[32rem] text-sm">
                        <caption className="sr-only">Saved repayment plans side by side</caption>
                        <thead><tr className="text-left"><th scope="col" className="p-2"><span className="sr-only">Measure</span></th>{rows.map((r) => <th key={r.id} scope="col" className="p-2 font-head font-semibold">{r.name}</th>)}</tr></thead>
                        <tbody>
                          {([
                            ['Extra goes to', (r: CompareRow) => STRATEGY_NAMES[r.strategy] ?? r.strategy],
                            ['Extra each month', (r: CompareRow) => money(r.id, r.extraPayment)],
                            ['Total owed when saved', (r: CompareRow) => money(r.id, r.totalDebt)],
                            ['Debt-free', (r: CompareRow) => (r.amortizing ? `${r.debtFreeDate ?? 'n/a'} (${years(r.payoffMonths)})` : 'Payments do not cover the interest')],
                            ['Interest you pay', (r: CompareRow) => money(r.id, r.totalInterest)],
                            ['Total you repay', (r: CompareRow) => money(r.id, r.totalRepaid)],
                            ['Interest saved vs minimums', (r: CompareRow) => (r.interestSavedVsMinimums === null ? '-' : money(r.id, r.interestSavedVsMinimums))],
                            ['Saved on', (r: CompareRow) => day(r.savedOn)],
                          ] as const).map(([label, get]) => (
                            <tr key={label} className="border-t border-[#eef0ec]"><th scope="row" className="p-2 text-left font-normal text-[#55606e]">{label}</th>{rows.map((r) => <td key={r.id} className="p-2 font-mono">{get(r)}</td>)}</tr>
                          ))}
                        </tbody>
                      </table>
                      <p className="mt-3 px-2 text-xs text-[#55606e]">Read from what you saved. Nothing is recalculated, so each plan shows the balances and rates it was saved with.</p>
                    </div>
                  )}
                </>
              )}
            </section>

                      <section id="federal-saved" hidden={tab !== 'federal-saved'} aria-labelledby="fs-h" className="scroll-mt-20 space-y-4">
              <h2 id="fs-h" className="font-head text-xl font-semibold">Federal comparisons</h2>
                <ul className="cp-card divide-y divide-[#eef0ec]">
                  {analyses.map((a) => (
                    <li key={a._id} className="flex flex-wrap items-center gap-3 p-4">
                      <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{a.name}</p><p className="text-xs text-[#55606e]">{day(a.createdAt)}{a.usesCurrentRules === false ? ' · made under earlier rules' : ''}</p></div>
                      <div className="flex gap-2">
                        <button type="button" className="cp-btn-secondary" disabled={!!busy} onClick={() => guarded(`pdf-${a._id}`, () => savedPlans.download('federal', a._id))}>{busy === `pdf-${a._id}` ? 'Preparing…' : 'Download PDF'}</button>
                        <button type="button" className="cp-btn-secondary" disabled={!!busy} onClick={() => removeAnalysis(a)} aria-label={`Delete ${a.name}`}>Delete</button>
                      </div>
                    </li>
                  ))}
                </ul>
            </section>

                      <section id="reminders" hidden={tab !== 'reminders'} aria-labelledby="rm-h" className="scroll-mt-20 space-y-4">
              <h2 id="rm-h" className="font-head text-xl font-semibold">Reminders and alerts</h2>
              <RemindersPanel />
            </section>
        </>
      )}
    </main>
  );
}
