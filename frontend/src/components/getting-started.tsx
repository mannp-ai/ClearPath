'use client';

import Link from 'next/link';
import { Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useOnboarding } from '@/lib/onboarding';
import { useBilling } from '@/lib/billing';
import { usePreferences } from '@/lib/preferences';

// Progress comes from what the person has really done: loans and scenarios are read from their account,
// the overview and the strategy comparison are recorded when those screens actually show their results.
export function GettingStarted({ loansCount, scenariosCount }: { loansCount: number; scenariosCount: number }) {
  const { userId } = usePreferences();
  const { state, update, ready } = useOnboarding(userId);
  const { pro } = useBilling();
  if (!ready) return null;

  const steps = [
    { title: 'Add your loans', hint: 'A balance, rate and minimum payment for each.', href: '/loans#add-loan', done: loansCount > 0 },
    { title: 'Review your debt overview', hint: 'Your totals and estimated payoff date.', href: '/overview', done: Boolean(state.overview) && loansCount > 0 },
    { title: 'Compare repayment strategies', hint: 'Minimums, Avalanche and Snowball side by side.', href: '/repayment', done: Boolean(state.compared) && loansCount > 0 },
    { title: 'Save your first scenario', hint: 'Keep a plan so you can come back to it.', href: '/repayment#save-scenario', done: scenariosCount > 0 },
  ].filter((step) => pro || step.href !== '/repayment#save-scenario'); // saving a plan is a Pro feature
  const finished = steps.filter((step) => step.done).length;
  if (finished === steps.length) return null;

  if (state.dismissed) {
    return (
      <button type="button" onClick={() => update({ dismissed: false })} className="inline-flex min-h-11 items-center text-sm font-medium text-[#0f3d32] underline-offset-4 hover:underline">
        Show the getting started checklist
      </button>
    );
  }

  const next = steps.findIndex((step) => !step.done);
  return (
    <section aria-labelledby="getting-started-title" className="cp-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="getting-started-title" className="text-base font-semibold">Getting started</h2>
          <p className="text-sm text-[#55606e]">{finished} of {steps.length} steps done</p>
        </div>
        <div className="-mr-2 -mt-2 flex">
          <button
            type="button"
            onClick={() => update({ minimised: !state.minimised })}
            aria-expanded={!state.minimised}
            aria-label={state.minimised ? 'Show the steps' : 'Minimise the checklist'}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[#55606e] hover:bg-[#eef0ec]"
          >
            {state.minimised ? <ChevronDown className="h-5 w-5" aria-hidden="true" /> : <ChevronUp className="h-5 w-5" aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => update({ dismissed: true })} aria-label="Hide the checklist" className="flex h-11 w-11 items-center justify-center rounded-lg text-[#55606e] hover:bg-[#eef0ec]">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-[#eef0ec]" role="progressbar" aria-label="Getting started progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={finished}>
        <div className="h-1.5 rounded-full bg-[#0f3d32]" style={{ width: `${(finished / steps.length) * 100}%` }} />
      </div>
      {!state.minimised && (
        <ol className="mt-4 space-y-1">
          {steps.map((step, i) => (
            <li key={step.title}>
              <Link href={step.href} className="flex min-h-11 items-start gap-3 rounded-lg px-1 py-2 hover:bg-[#f3efe7]">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    step.done ? 'bg-[#0f3d32] text-[#d8f2a7]' : i === next ? 'border-2 border-[#0f3d32] text-[#0f3d32]' : 'border border-[#cfd4dc] text-[#55606e]'
                  }`}
                >
                  {step.done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span>
                  <span className={`block text-sm font-medium ${step.done ? 'text-[#55606e] line-through' : ''}`}>
                    {step.title}
                    <span className="sr-only">{step.done ? ', done' : i === next ? ', next step' : ''}</span>
                  </span>
                  {!step.done && <span className="block text-xs text-[#55606e]">{step.hint}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
