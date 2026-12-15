'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchLoans, getApiErrorMessage, type LoanRecord } from '@/lib/api';
import { federal, type Borrower, type Era, type FederalResult, type Filing } from '@/lib/modules';
import { useBilling } from '@/lib/billing';
import { PlanCheckFailed, ProLock } from '@/components/pro';
import { EmptyState } from '@/components/empty-state';
import { ErrorBox, Field, Loading, Notice, PageHeader, PlanCards, RuleFootnote, SaveBar } from '@/components/module-ui';

const ERAS: Array<{ value: Era; label: string }> = [
  { value: '2014-to-2026', label: 'Made between 1 July 2014 and 30 June 2026' },
  { value: 'on-or-after-2026', label: 'Made on or after 1 July 2026' },
  { value: 'before-2014', label: 'Made before 1 July 2014' },
];
const FILING: Array<{ value: Filing; label: string }> = [
  { value: 'single', label: 'Single' },
  { value: 'married-joint', label: 'Married, filing jointly' },
  { value: 'married-separate', label: 'Married, filing separately' },
  { value: 'head-of-household', label: 'Head of household' },
];

type Pick = { selected: boolean; era: Era; parentPlus: boolean };

export default function FederalPage() {
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [agi, setAgi] = useState('');
  const [household, setHousehold] = useState('1');
  const [dependents, setDependents] = useState('0');
  const [filing, setFiling] = useState<Filing>('single');
  const [growth, setGrowth] = useState('0');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<FederalResult | null>(null);
  const { pro, error: billingError, retry: retryBilling } = useBilling();

  useEffect(() => {
    let active = true;
    fetchLoans()
      .then((list) => {
        if (!active) return;
        setLoans(list);
        setPicks(Object.fromEntries(list.filter((l) => l.type !== 'Private').map((l) => [l._id, { selected: l.type === 'Federal', era: '2014-to-2026' as Era, parentPlus: false }])));
      })
      .catch((e: unknown) => active && setError(getApiErrorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const eligibleLoans = loans.filter((l) => l.type !== 'Private');
  const privateCount = loans.length - eligibleLoans.length;
  const nonUsd = eligibleLoans.some((l) => (l.currency ?? 'USD') !== 'USD');
  const chosen = eligibleLoans.filter((l) => picks[l._id]?.selected);

  const request = (): { loans: Array<{ loanId: string; era: Era; parentPlus?: boolean }>; borrower: Borrower } | null => {
    const income = Number(agi);
    if (agi.trim() === '' || !Number.isFinite(income) || income < 0) { setError('Enter your adjusted gross income (0 or more).'); return null; }
    if (!chosen.length) { setError('Choose at least one federal loan.'); return null; }
    const hh = Number(household), dep = Number(dependents), g = Number(growth);
    if (!Number.isInteger(hh) || hh < 1 || !Number.isInteger(dep) || dep < 0 || !Number.isFinite(g)) { setError('Check household size, dependents and income growth.'); return null; }
    return { loans: chosen.map((l) => ({ loanId: l._id, era: picks[l._id].era, parentPlus: picks[l._id].parentPlus || undefined })), borrower: { agi: income, householdSize: hh, dependents: dep, filingStatus: filing, incomeGrowthPct: g } };
  };

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setMessage('');
    const body = request();
    if (!body) return;
    setRunning(true);
    try { setResult(await federal.compare(body)); } catch (err) { setResult(null); setError(getApiErrorMessage(err)); } finally { setRunning(false); }
  };

  const save = async (name: string) => {
    const body = request();
    if (!body) return;
    setSaving(true); setError('');
    try { await federal.save(name, body); setMessage(`Saved “${name}”. You will find it under Saved plans.`); } catch (err) { setError(getApiErrorMessage(err)); } finally { setSaving(false); }
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-8 sm:px-8">
      <PageHeader title="Federal repayment plans">
        See what your monthly payment and total cost could look like under the federal plans that may apply to your loans. These are estimates from published rules, not a decision about your account.
      </PageHeader>
      <ErrorBox message={error} />
      {message && <Notice>{message}</Notice>}

      {loading ? (
        <Loading label="Loading your loans…" />
      ) : eligibleLoans.length === 0 ? (
        <EmptyState id="federal-empty" title="Add a federal loan to compare plans" actions={<Link href="/loans#add-loan" className="cp-btn-primary">Add a loan</Link>}>
          <p>Federal repayment plans apply to federal student loans. Add a loan marked Federal (or Not sure, if you are checking) and ClearPath will compare the plans for it.</p>
          {privateCount > 0 && <p className="text-sm text-[#55606e]">Your private loans are not covered by federal plans, so they are left out here.</p>}
        </EmptyState>
      ) : nonUsd ? (
        <Notice tone="warn">Federal repayment plans are calculated in US dollars only, and one of your loans uses another currency. ClearPath does not convert currencies.</Notice>
      ) : (
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <form onSubmit={run} className="cp-card space-y-5 p-5 sm:p-6 lg:col-span-5" aria-label="Federal plan inputs">
            <fieldset className="space-y-3">
              <legend className="font-head text-base font-semibold">Which loans?</legend>
              {eligibleLoans.map((l) => {
                const p = picks[l._id];
                return (
                  <div key={l._id} className="rounded-lg border border-[#e5e8ee] p-3">
                    <label className="flex min-h-6 items-center gap-2 text-sm font-medium">
                      <input type="checkbox" className="h-5 w-5" checked={p?.selected ?? false} onChange={(e) => setPicks({ ...picks, [l._id]: { ...p, selected: e.target.checked } })} />
                      {l.name} <span className="font-normal text-[#55606e]">({l.type})</span>
                    </label>
                    {p?.selected && (
                      <div className="mt-3 space-y-2">
                        <Field id={`era-${l._id}`} label="When was this loan made?">
                          <select id={`era-${l._id}`} className="cp-input" value={p.era} onChange={(e) => setPicks({ ...picks, [l._id]: { ...p, era: e.target.value as Era } })}>
                            {ERAS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        </Field>
                        <label className="flex items-center gap-2 text-xs"><input type="checkbox" className="h-5 w-5" checked={p.parentPlus} onChange={(e) => setPicks({ ...picks, [l._id]: { ...p, parentPlus: e.target.checked } })} /> This is a Parent PLUS loan</label>
                      </div>
                    )}
                  </div>
                );
              })}
              {privateCount > 0 && <p className="text-xs text-[#55606e]">{privateCount} private {privateCount === 1 ? 'loan is' : 'loans are'} not shown: federal plans do not apply to private loans.</p>}
            </fieldset>

            <Field id="agi" label="Adjusted gross income (per year, USD)" hint="From your tax return. ClearPath never asks for a Social Security number or any account details.">
              <input id="agi" className="cp-input font-mono" type="number" min="0" step="1" required value={agi} onChange={(e) => setAgi(e.target.value)} aria-describedby="agi-hint" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="household" label="Household size"><input id="household" className="cp-input" type="number" min="1" max="20" step="1" required value={household} onChange={(e) => setHousehold(e.target.value)} /></Field>
              <Field id="dependents" label="Dependents"><input id="dependents" className="cp-input" type="number" min="0" max="20" step="1" required value={dependents} onChange={(e) => setDependents(e.target.value)} /></Field>
            </div>
            <Field id="filing" label="Tax filing status">
              <select id="filing" className="cp-input" value={filing} onChange={(e) => setFiling(e.target.value as Filing)}>{FILING.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
            </Field>
            <Field id="growth" label="Expected income growth per year (%)" hint="Optional. 0 keeps your income flat.">
              <input id="growth" className="cp-input" type="number" min="-10" max="20" step="0.1" value={growth} onChange={(e) => setGrowth(e.target.value)} aria-describedby="growth-hint" />
            </Field>
            <button type="submit" disabled={running} className="cp-btn-primary w-full">{running ? 'Comparing…' : 'Compare plans'}</button>
          </form>

          <div className="space-y-6 lg:col-span-7">
            {running ? (
              <Loading label="Working out each plan…" />
            ) : result ? (
              <>
                <PlanCards plans={result.plans} differences={result.differences} />
                <RuleFootnote rules={result.rules} />
                {pro ? <SaveBar onSave={save} saving={saving} label="Save this comparison as" /> : billingError ? <PlanCheckFailed retry={retryBilling} /> : <ProLock id="federal-lock" title="Keep this comparison"><p>Saving it, getting a PDF report and being told when the rules change are part of ClearPath Pro.</p></ProLock>}
              </>
            ) : (
              <EmptyState id="federal-start" title="Your comparison will appear here">
                <p>Choose your federal loans, enter your income and household, then compare. You will see each plan’s payment, how long it takes, what you pay, and what would be forgiven if every rule is met.</p>
                <p className="text-sm text-[#55606e]">Results use a published rule set with a review date and sources, shown under every result.</p>
              </EmptyState>
            )}
          </div>
        </div>
      )}

    </main>
  );
}
