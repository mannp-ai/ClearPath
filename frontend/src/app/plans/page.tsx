'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { deleteScenario, fetchScenarios, getApiErrorMessage, type ScenarioRecord } from '@/lib/api';
import { useBilling } from '@/lib/billing';
import { federal, savedPlans, type CompareRow, type SavedRow } from '@/lib/modules';
import { EmptyState } from '@/components/empty-state';
import { PlanCheckFailed, ProLock } from '@/components/pro';
import { RemindersPanel } from '@/components/reminders-panel';
import { ErrorBox, Loading, Notice, PageHeader, day, usd, years } from '@/components/module-ui';

export default function PlansPage() {
  const { pro, loading: billingLoading, error: billingError, retry: retryBilling } = useBilling();
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [analyses, setAnalyses] = useState<SavedRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [rows, setRows] = useState<CompareRow[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    let active = true;
    fetchScenarios()
      .then((s) => active && setScenarios(s))
      .catch((e: unknown) => active && setError(getApiErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!pro) return;
    let active = true;
    federal.list().then((a) => active && setAnalyses(a)).catch((e: unknown) => active && setError(getApiErrorMessage(e)));
    return () => { active = false; };
  }, [pro]);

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

  const nav = [['repayment-plans', 'Repayment plans'], ['federal-saved', 'Federal comparisons'], ['reminders', 'Reminders and alerts']] as const;

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Saved plans">Keep your plans, compare them side by side, get a report to keep, and be reminded of the dates that matter.</PageHeader>
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}

      {billingLoading || loading ? <Loading label="Loading your plans…" /> : (
        <>
          {billingError && <PlanCheckFailed retry={retryBilling} />}
          {!pro && !billingError && (
            <ProLock id="plans-lock" title="Saved plans, reminders and reports">
              <p>Saving plans, comparing them side by side, reminders, rule-change alerts and PDF reports are part of ClearPath Pro. Everything you have already saved stays here, and the planner and comparisons stay free.</p>
            </ProLock>
          )}

          {pro && <nav aria-label="On this page" className="flex flex-wrap gap-2">{nav.map(([id, label]) => (<a key={id} href={`#${id}`} className="cp-btn-secondary">{label}</a>))}</nav>}

          {(pro || scenarios.length > 0) && (
            <section id="repayment-plans" aria-labelledby="rp-h" className="scroll-mt-20 space-y-4">
              <h2 id="rp-h" className="font-head text-xl font-semibold">Repayment plans</h2>
              {scenarios.length === 0 ? (
                <EmptyState id="rp-empty" title="No saved plans yet" actions={<Link href="/repayment" className="cp-btn-primary">Open the repayment planner</Link>}>
                  <p>Work out a plan in the repayment planner, name it and save it. It will be kept here, so you can compare it with other plans later.</p>
                </EmptyState>
              ) : (
                <>
                  <ul className="cp-card divide-y divide-[#eef0ec]">
                    {scenarios.map((s) => (
                      <li key={s._id} className="flex flex-wrap items-center gap-3 p-4">
                        {pro && <input type="checkbox" className="h-6 w-6" checked={picked.includes(s._id)} onChange={() => toggle(s._id)} disabled={!picked.includes(s._id) && picked.length >= 4} aria-label={`Compare ${s.name}`} />}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold">{s.name}</p>
                          <p className="text-xs text-[#55606e]">{s.strategy} · {s.loanSnapshot?.length ?? 0} {s.loanSnapshot?.length === 1 ? 'loan' : 'loans'} · {usd(s.extraPayment)} a month extra</p>
                        </div>
                        <div className="flex gap-2">
                          {pro && <button type="button" className="cp-btn-secondary" disabled={!!busy} onClick={() => guarded(`pdf-${s._id}`, () => savedPlans.download('scenarios', s._id))}>{busy === `pdf-${s._id}` ? 'Preparing…' : 'Download PDF'}</button>}
                          <button type="button" className="cp-btn-secondary" disabled={!!busy} onClick={() => removeScenario(s)} aria-label={`Delete ${s.name}`}>Delete</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {pro && (
                    <div className="flex flex-wrap items-center gap-3">
                      <button type="button" className="cp-btn-primary" disabled={picked.length < 2 || !!busy} onClick={compare}>{busy === 'compare' ? 'Comparing…' : 'Compare selected'}</button>
                      <p className="text-sm text-[#55606e]">{picked.length < 2 ? 'Tick two to four plans to compare them.' : `${picked.length} selected`}</p>
                    </div>
                  )}
                  {rows && (
                    <div className="cp-card overflow-x-auto p-2 sm:p-4">
                      {notice && <p className="mb-3 rounded-lg border border-[#f2d58a] bg-[#fffbeb] p-3 text-sm text-[#6b4300]">{notice}</p>}
                      <table className="w-full min-w-[32rem] text-sm">
                        <caption className="sr-only">Saved repayment plans side by side</caption>
                        <thead><tr className="text-left"><th scope="col" className="p-2"><span className="sr-only">Measure</span></th>{rows.map((r) => <th key={r.id} scope="col" className="p-2 font-head font-semibold">{r.name}</th>)}</tr></thead>
                        <tbody>
                          {([
                            ['Strategy', (r: CompareRow) => r.strategy],
                            ['Extra each month', (r: CompareRow) => usd(r.extraPayment)],
                            ['Total owed when saved', (r: CompareRow) => usd(r.totalDebt)],
                            ['Debt-free', (r: CompareRow) => (r.amortizing ? `${r.debtFreeDate ?? 'n/a'} (${years(r.payoffMonths)})` : 'Payments do not cover the interest')],
                            ['Interest you pay', (r: CompareRow) => usd(r.totalInterest)],
                            ['Total you repay', (r: CompareRow) => usd(r.totalRepaid)],
                            ['Interest saved vs minimums', (r: CompareRow) => (r.interestSavedVsMinimums === null ? '-' : usd(r.interestSavedVsMinimums))],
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
          )}

          {pro && (
            <section id="federal-saved" aria-labelledby="fs-h" className="scroll-mt-20 space-y-4">
              <h2 id="fs-h" className="font-head text-xl font-semibold">Federal comparisons</h2>
              {analyses.length === 0 ? (
                <EmptyState id="fs-empty" title="No saved federal comparisons" actions={<Link href="/federal" className="cp-btn-primary">Compare federal plans</Link>}>
                  <p>Compare the federal repayment plans for your loans and choose Save. You can then download it as a PDF.</p>
                </EmptyState>
              ) : (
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
              )}
            </section>
          )}

          {pro && (
            <section id="reminders" aria-labelledby="rm-h" className="scroll-mt-20 space-y-4">
              <h2 id="rm-h" className="font-head text-xl font-semibold">Reminders and alerts</h2>
              <RemindersPanel />
            </section>
          )}
        </>
      )}
    </main>
  );
}
