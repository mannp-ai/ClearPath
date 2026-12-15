'use client';

import type { ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { PlanResult, RulesInfo } from '@/lib/modules';

export const usd = (v: number | null | undefined) => (v === null || v === undefined ? 'n/a' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v));
export const years = (months: number | null) => (months === null ? 'n/a' : months < 12 ? `${months} months` : `${Math.floor(months / 12)} yr ${months % 12} mo`);
export const day = (iso?: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : '');

export function PageHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="cp-masthead">
      <h1 className="font-head">{title}</h1>
      <p className="mt-1 max-w-3xl text-sm text-[#55606e]">{children}</p>
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded-lg border border-[#fecaca] bg-[#fef2f2] p-4 text-sm text-[#b91c1c]">
      {message}
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="cp-card p-10 text-center text-sm text-[#55606e]">
      <div className="mb-3 inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#0f3d32] border-t-transparent" />
      <p>{label}</p>
    </div>
  );
}

export function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-[#2b3140]">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-[#55606e]">{hint}</p>}
    </div>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  const cls = tone === 'warn' ? 'border-[#f2d58a] bg-[#fffbeb] text-[#6b4300]' : 'border-[#d6e4dc] bg-[#f1f7f3] text-[#1e3a2f]';
  return <div role="note" className={`rounded-lg border p-4 text-sm ${cls}`}>{children}</div>;
}

const BADGE: Record<string, string> = { verified: 'Rule verified', partly: 'Rule partly verified', unverified: 'Rule not verified' };

// Where the rules used come from and what could not be checked. Shown on every result that depends on federal rules.
export function RuleFootnote({ rules }: { rules: RulesInfo }) {
  return (
    <details className="cp-card p-4 text-sm">
      <summary className="cursor-pointer font-semibold text-[#0b0f1a]">Rules used: {rules.label} (last reviewed {day(rules.lastReviewed)})</summary>
      <div className="mt-3 space-y-3 text-[#2b3140]">
        <p>Sources:</p>
        <ul className="list-disc space-y-1 pl-5">
          {rules.sources.map((s) => (
            <li key={s.url}><a className="underline" href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
          ))}
        </ul>
        {rules.unresolved.length > 0 && (
          <>
            <p className="font-medium">Not verified, so not relied on or flagged in the results:</p>
            <ul className="list-disc space-y-1 pl-5">{rules.unresolved.map((u) => <li key={u}>{u}</li>)}</ul>
          </>
        )}
      </div>
    </details>
  );
}

export function PlanCards({ plans, differences }: { plans: PlanResult[]; differences: string[] }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((p) => (
          <article key={p.plan} className="cp-card p-5" aria-labelledby={`plan-${p.plan}`}>
            <div className="flex items-start justify-between gap-3">
              <h2 id={`plan-${p.plan}`} className="font-head text-base font-semibold">{p.name}</h2>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${p.verification === 'verified' ? 'bg-[#e4f3df] text-[#1e5a2a]' : 'bg-[#fff3d6] text-[#6b4300]'}`}>{BADGE[p.verification]}</span>
            </div>
            <p className="mt-2 text-sm text-[#2b3140]">{p.eligibility}</p>
            {p.eligible && p.initialMonthlyPayment !== null && (
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div><dt className="text-xs text-[#55606e]">Monthly payment</dt><dd className="font-mono font-semibold">{usd(p.initialMonthlyPayment)}{p.finalMonthlyPayment !== null && p.finalMonthlyPayment !== p.initialMonthlyPayment ? ` → ${usd(p.finalMonthlyPayment)}` : ''}</dd></div>
                <div><dt className="text-xs text-[#55606e]">Time to finish</dt><dd className="font-mono font-semibold">{p.payoffMonths === null ? 'n/a' : `${years(p.payoffMonths)}${p.payoffDate ? ` (${p.payoffDate})` : ''}`}</dd></div>
                <div><dt className="text-xs text-[#55606e]">You pay in total</dt><dd className="font-mono font-semibold">{usd(p.totalPaid)}</dd></div>
                <div><dt className="text-xs text-[#55606e]">Interest you pay</dt><dd className="font-mono font-semibold">{usd(p.totalInterest)}</dd></div>
                {p.interestWaived > 0 && <div><dt className="text-xs text-[#55606e]">Unpaid interest not charged</dt><dd className="font-mono font-semibold">{usd(p.interestWaived)}</dd></div>}
                {p.principalMatched > 0 && <div><dt className="text-xs text-[#55606e]">Principal match</dt><dd className="font-mono font-semibold">{usd(p.principalMatched)}</dd></div>}
                {p.forgiven > 0 && <div className="col-span-2"><dt className="text-xs text-[#55606e]">Balance forgiven after {p.forgivenAfterMonths} payments (if all rules are met)</dt><dd className="font-mono font-semibold">{usd(p.forgiven)}</dd></div>}
              </dl>
            )}
            {p.loansExcluded.length > 0 && (
              <ul className="mt-3 list-disc pl-5 text-xs text-[#55606e]">{p.loansExcluded.map((l) => <li key={l.id}>{l.reason}</li>)}</ul>
            )}
            <details className="mt-3 text-xs text-[#2b3140]">
              <summary className="cursor-pointer font-medium">How this was worked out</summary>
              <p className="mt-2">{p.explanation}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">{p.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
            </details>
            <p className="mt-3 text-xs text-[#55606e]">{p.officialDetermination}</p>
          </article>
        ))}
      </div>
      {differences.length > 0 && (
        <section className="cp-card p-5" aria-labelledby="differences">
          <h2 id="differences" className="font-head text-base font-semibold">What differs between the plans</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#2b3140]">{differences.map((d) => <li key={d}>{d}</li>)}</ul>
        </section>
      )}
    </div>
  );
}

export function SaveBar({ onSave, saving, label }: { onSave: (name: string) => void; saving: boolean; label: string }) {
  return (
    <form
      className="cp-card flex flex-wrap items-end gap-3 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const name = new FormData(e.currentTarget).get('name');
        if (typeof name === 'string' && name.trim()) onSave(name.trim());
      }}
    >
      <div className="min-w-[12rem] flex-1">
        <label htmlFor="save-name" className="mb-1.5 block text-xs font-medium text-[#2b3140]">{label}</label>
        <input id="save-name" name="name" required maxLength={100} className="cp-input" placeholder="For example: Baseline" />
      </div>
      <button type="submit" disabled={saving} className="cp-btn-primary">{saving ? 'Saving…' : 'Save'}</button>
    </form>
  );
}

export function WarnIcon() {
  return <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />;
}
