'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LoanRecord, RepaymentComparison } from '@/lib/api';
import { monthsLater, useFirstPayment } from '@/lib/first-payment';
import { usePreferences } from '@/lib/preferences';

function duration(months: number) {
  const y = Math.floor(months / 12), m = months % 12;
  return [y && `${y} year${y === 1 ? '' : 's'}`, m && `${m} month${m === 1 ? '' : 's'}`].filter(Boolean).join(' ');
}

// The one thing a borrower needs: what to pay, where the extra goes and when it ends.
export function NextPayment({ loans, plan, extra, money, children }: { loans: LoanRecord[]; plan: RepaymentComparison; extra: number; money: (v: number | string) => string; children?: ReactNode }) {
  const { userId } = usePreferences();
  const [firstPayment, setFirstPayment] = useFirstPayment(userId);
  const later = monthsLater(firstPayment);
  const best = plan.avalanche;
  const first = best.schedule?.[0];
  if (!best.is_amortizing || !first || !best.payoff_months) return null;
  // Same order the avalanche calculation uses: highest rate, then smallest balance.
  const target = [...loans].sort((a, b) => b.interest_rate - a.interest_rate || a.balance - b.balance)[0];

  return (
    <section aria-labelledby="pay-title" className="rounded-2xl bg-[#0f3d32] p-6 text-white sm:p-8">
      <h2 id="pay-title" className="text-sm font-semibold text-[#d8f2a7]">Your plan</h2>
      <p className="font-head mt-2 text-3xl font-semibold sm:text-4xl">Pay {money(first.total_payment)} a month</p>
      <p className="mt-2 text-[#d5e2dc]">
        {extra > 0
          ? <>That is every minimum, plus {money(extra)} extra on <strong className="text-white">{target.name}</strong> (your highest rate, {target.interest_rate}%).</>
          : 'That is the minimum on every loan. Adding even a little extra ends it sooner.'}
      </p>
      <dl className="mt-5 grid gap-4 border-t border-white/20 pt-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-[#d5e2dc]">{later ? 'Debt-free date' : 'Debt-free if you start next month'}</dt>
          <dd className="font-head text-2xl font-semibold">{best.estimated_debt_free_date}</dd>
        </div>
        <div>
          <dt className="text-sm text-[#d5e2dc]">Time to pay off</dt>
          <dd className="font-head text-2xl font-semibold">{duration(best.payoff_months)}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor="first-payment" className="text-sm font-semibold">When do your payments start?</label>
        <input id="first-payment" type="month" className="cp-input w-auto" placeholder="YYYY-MM" value={firstPayment} onChange={(e) => setFirstPayment(e.target.value)} />
      </div>
      <p className="mt-2 text-sm text-[#d5e2dc]">
        {later ? 'Interest that builds before your first payment is not included.' : 'Still studying or in your grace period? Pick the month of your first payment.'}{' '}
        <Link href="/planner" className="inline-block min-h-6 font-semibold text-white underline">See what you will owe</Link>
      </p>
      {children && <div className="mt-5">{children}</div>}
    </section>
  );
}
