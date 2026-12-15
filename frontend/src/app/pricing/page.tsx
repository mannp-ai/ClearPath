'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { PRO_FEATURES, requestPro, useBilling } from '@/lib/billing';
import { getApiErrorMessage } from '@/lib/api';
import { ProBadge } from '@/components/pro';

const FREE = [
  'Add and manage all your loans',
  'Repayment planner: minimums, Avalanche, Snowball and extra payments',
  'Payoff timeline and amortisation table',
  'Refinancing check, with a clear warning about the federal protections you would lose',
  'Federal repayment plan comparison, including Standard and RAP',
];

export default function PricingPage() {
  const { status, loading, setStatus } = useBilling();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const ask = async () => {
    setBusy(true); setError('');
    try { await requestPro(); setStatus(status ? { ...status, requested: true } : status); } catch (e) { setError(getApiErrorMessage(e)); } finally { setBusy(false); }
  };

  let action: React.ReactNode = null;
  if (!loading) {
    if (!status) action = <Link href="/register" className="cp-btn-primary">Create a free account</Link>;
    else if (status.pro) action = <p role="status" className="text-sm font-medium">You have ClearPath Pro{status.proUntil ? ` until ${new Date(status.proUntil).toLocaleDateString('en-US', { dateStyle: 'medium' })}` : ''}. <Link href="/plans" className="underline">Open saved plans</Link></p>;
    else if (status.requested) action = <p role="status" className="text-sm">Thanks, we have noted your interest. We have not set up email yet, so we cannot message you about it.</p>;
    else action = <button type="button" onClick={ask} disabled={busy} className="cp-btn-primary">{busy ? 'Saving…' : 'Tell me when Pro opens'}</button>;
  }

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="font-head text-4xl font-semibold tracking-tight sm:text-5xl">Free to plan. Pro to keep.</h1>
        <p className="mt-4 text-lg text-[#2b3140]">Everything you need to understand your loans is free. Pro is for people who want to keep their plans, be reminded of the dates that matter and take a report with them.</p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="free-h" className="cp-card p-6 sm:p-8">
          <h2 id="free-h" className="font-head text-2xl font-semibold">Free</h2>
          <p className="mt-1 text-sm text-[#55606e]">For everyone, with no card needed.</p>
          <ul className="mt-6 space-y-3 text-sm">
            {FREE.map((item) => (<li key={item} className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{item}</li>))}
          </ul>
        </section>
        <section aria-labelledby="pro-h" className="rounded-xl bg-[#0f3d32] p-6 text-white sm:p-8">
          <h2 id="pro-h" className="font-head text-2xl font-semibold">ClearPath <ProBadge className="align-middle" /></h2>
          <p className="mt-1 text-sm text-[#c9d8d1]">Everything in Free, plus:</p>
          <ul className="mt-6 space-y-4 text-sm">
            {PRO_FEATURES.map((f) => (<li key={f.title} className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#d8f2a7]" aria-hidden="true" /><span><strong className="font-semibold">{f.title}.</strong> <span className="text-[#c9d8d1]">{f.detail}</span></span></li>))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="open-h" className="cp-card mt-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <h2 id="open-h" className="font-head text-lg font-semibold">Pro is not on sale yet</h2>
          <p className="mt-1 text-sm text-[#2b3140]">Payments are not switched on, so nothing is charged and no price is set. Register your interest and we will tell you once it opens. Your Free features stay free.</p>
        </div>
        <div className="shrink-0">{action}</div>
      </section>
      {error && <p role="alert" className="mt-4 text-sm text-[#b91c1c]">{error}</p>}

      <p className="mt-8 max-w-2xl text-xs text-[#55606e]">ClearPath gives estimates from the figures you enter. It is not a lender, a servicer or financial advice, and it does not guarantee any saving or outcome.</p>
    </main>
  );
}
