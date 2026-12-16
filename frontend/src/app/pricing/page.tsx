import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';

export const metadata: Metadata = { title: 'Pricing' };

const INCLUDED = [
  'Add and manage all your loans',
  'Repayment planner: minimums, Avalanche, Snowball and extra payments',
  'Payoff timeline and month-by-month schedule',
  'Federal repayment plan comparison, including Standard and RAP',
  'Refinancing check, with a warning about the federal protections you would lose',
  'Saved plans and side-by-side comparison',
  'Deadline and recertification reminders, shown in the app',
  'Federal rule-change alerts, shown in the app',
  'Personalised PDF reports',
];

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="font-head text-4xl font-semibold tracking-tight sm:text-5xl">Free for students and graduates.</h1>
      <p className="mt-4 text-lg text-[#2b3140]">You pay nothing and no card is needed. Our plan is for schools and employers to fund ClearPath.</p>
      <ul className="cp-card mt-10 space-y-3 p-6 text-sm sm:p-8">
        {INCLUDED.map((item) => (<li key={item} className="flex gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{item}</li>))}
      </ul>
      <Link href="/register" className="cp-btn-primary mt-8 inline-flex">Create a free account</Link>
      <p className="mt-8 text-xs text-[#55606e]">ClearPath gives estimates from the figures you enter. It is not a lender, a servicer or financial advice, and it does not guarantee any saving or outcome.</p>
    </main>
  );
}
