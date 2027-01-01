import type { Metadata } from 'next';
import Link from 'next/link';
import { Check, Plus } from 'lucide-react';
import { BuyPro } from '@/components/buy-pro';
import { getContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Pricing | ClearPath', description: 'ClearPath is free to start. Pro is ₹100 for 30 days or ₹799 for a year, paid once, with no auto-renewal.' };

// India pilot prices; the amounts actually charged live in backend/src/services/razorpay.ts.
// Three tickets, one highlighted. The small line under each price breaks it down so it can be judged at a glance.
const PRO = ['Save your plans and compare them side by side', 'Reminders for your loan dates, in the app', 'PDF report to show your parents or bank'];
const PLANS = [
  { id: 'free', name: 'Free', when: 'Find your way out', price: '₹0', unit: 'No card or UPI needed', head: 'You get:', features: ['All your education loans in one place, in rupees', 'Your monthly EMI and debt-free date', 'Which loan to pay extra on', 'A plan for before your first EMI', 'Balance transfer check', 'Lessons and calculator'] },
  { id: 'yearly', name: 'Pro · 1 year', when: 'Stay on track all year', price: '₹799', unit: 'About ₹67 a month · save ₹401', head: 'Everything in Free, plus:', features: PRO },
  { id: 'monthly', name: 'Pro · 30 days', when: 'Try it once', price: '₹100', unit: 'About ₹3.30 a day', head: 'Everything in Free, plus:', features: PRO },
] as const;

const ANSWERS = [
  ['Do I have to pay to start?', 'No. Make an account and add your loans without a card or UPI.'],
  ['Will money be taken every month?', 'No. You pay once for 30 days or a year. There is no auto-debit or UPI AutoPay, and nothing renews by itself.'],
  ['Can a parent pay for it?', 'Yes. Sign in to your account, and whoever is paying can approve the UPI or card payment.'],
  ['What happens when my Pro ends?', 'You go back to Free. Your loans stay where they are.'],
  ['Is ClearPath a lender?', 'No. It does not lend or take loan payments. Results are estimates from the figures you enter.'],
];

// The free server can take longer than this to wake, so only a clear "false" hides the buy buttons; the server still decides.
async function paymentsOn(): Promise<boolean> {
  const base = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/api/v1/billing/config`, { next: { revalidate: 60 }, signal: AbortSignal.timeout(8000) });
    return !res.ok || (await res.json()).paymentsEnabled !== false;
  } catch {
    return true;
  }
}

const Underline = ({ children }: { children: React.ReactNode }) => <span className="underline decoration-[#b7e36b] decoration-[6px] underline-offset-[6px]">{children}</span>;

export default async function PricingPage() {
  const selling = await paymentsOn();
  // Publishing the page "pricing" changes the headline and intro. Prices stay with the checkout so they always match.
  const page = await getContent('page', 'pricing');
  return (
    <main className="w-full flex-1">
      <div className="mx-auto max-w-5xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="text-center">
          <p className="mx-auto w-fit rounded-full bg-[#d8f2a7] px-3 py-1 text-xs font-semibold text-[#0a2e25]">{selling ? 'Student pricing' : 'Everything is free while we launch'}</p>
          <h1 className="font-head mx-auto mt-4 max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">{page?.title || <>Know the day your loan <Underline>ends</Underline></>}</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-[#4a5361]">{page?.summary || `Start for ₹0. ${selling ? 'Pay only if you want to keep your plans and get reminders.' : 'Nothing to choose and nothing to pay today.'}`}</p>
        </div>

        <div className="mt-12 grid items-stretch gap-6 md:grid-cols-3">
          {PLANS.map((plan) => {
            const best = plan.id === 'yearly';
            return (
              <article key={plan.id} aria-labelledby={`plan-${plan.id}`} className={`flex flex-col rounded-3xl p-6 shadow-sm ${best ? 'bg-[#0f3d32] text-white md:-mt-4 md:pt-10 md:shadow-xl' : 'border border-[#e5e8ee] bg-white'}`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 id={`plan-${plan.id}`} className="font-head text-xl font-semibold">{plan.name}</h2>
                  {best && <span className="rounded-full bg-[#d8f2a7] px-3 py-1 text-xs font-semibold text-[#0a2e25]">Best value</span>}
                </div>
                <p className={`mt-1 text-sm ${best ? 'text-[#d5e2dc]' : 'text-[#55606e]'}`}>{plan.when}</p>

                {/* Ticket tear line: two notches in the page colour and a dashed rule. */}
                <div className="relative -mx-6 my-5" aria-hidden="true">
                  <div className={`border-t-2 border-dashed ${best ? 'border-white/30' : 'border-[#d9ded6]'}`} />
                  <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#fafbf9]" />
                  <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#fafbf9]" />
                </div>

                <p className="font-head text-5xl font-semibold tracking-tight">{plan.price}</p>
                <p className={`mt-1 text-sm font-medium ${best ? 'text-[#d8f2a7]' : 'text-[#0f6b53]'}`}>{plan.unit}</p>

                <p className="mt-6 text-sm font-semibold">{plan.head}</p>
                <ul className="mt-3 flex-1 space-y-3 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-3"><span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#d8f2a7] text-[#0a2e25]"><Check className="h-3 w-3" aria-hidden="true" /></span>{f}</li>
                  ))}
                </ul>

                {plan.id === 'free' ? <Link href="/register" className="cp-btn-secondary mt-6 w-full justify-center text-center">Start free</Link>
                  : selling ? <BuyPro period={plan.id} />
                  : <Link href="/register" className={`${best ? 'cp-btn-lime' : 'cp-btn-secondary'} mt-6 w-full justify-center text-center`}>Use it free for now</Link>}
              </article>
            );
          })}
        </div>
        <p className="mt-5 text-center text-sm text-[#55606e]">{selling ? 'Pay once with UPI or card through Razorpay. Nothing renews by itself.' : 'Pro is not on sale yet. These are the prices it will open at.'} <Link href="/refunds" className="font-semibold underline">7-day refund</Link>.</p>

        <section aria-labelledby="pricing-faq" className="mx-auto mt-16 max-w-2xl">
          <h2 id="pricing-faq" className="font-head text-center text-3xl font-semibold">Questions before you <Underline>start</Underline></h2>
          <div className="mt-8 space-y-3">
            {ANSWERS.map(([q, a]) => (
              <details key={q} className="cp-card group p-4">
                <summary className="flex min-h-6 cursor-pointer list-none items-center gap-3 font-semibold">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#d8f2a7] text-[#0a2e25] transition-transform group-open:rotate-45"><Plus className="h-4 w-4" aria-hidden="true" /></span>{q}
                </summary>
                <p className="mt-2 pl-9 text-sm text-[#4a5361]">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-[#55606e]">Still unsure? <Link href="/contact" className="font-semibold underline">Ask us</Link>.</p>
        </section>
      </div>

      <section aria-labelledby="start" className="mt-16 bg-[#0f3d32] px-4 py-16 text-center text-white">
        <h2 id="start" className="font-head text-3xl font-semibold">Add one loan. See your date.</h2>
        <p className="mt-2 text-[#d5e2dc]">You need the balance, interest rate and monthly payment.</p>
        <Link href="/register" className="cp-btn-lime mt-6 inline-flex">Create my free account</Link>
      </section>
    </main>
  );
}
