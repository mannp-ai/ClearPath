import Link from 'next/link';
import { BellRing, ListChecks, Route } from 'lucide-react';
import { PayoffDemo } from '@/components/payoff-demo';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

const INTRO = 'Start free with no card. The Pricing page shows which features are part of Pro.';
export const generateMetadata = () => contentMetadata('page', 'product', 'Product', INTRO);

const GROUPS = [
  [ListChecks, 'What do I owe?', ['Add and manage all your loans', 'Payoff timeline and month-by-month schedule', 'Personalised PDF reports']],
  [Route, 'What is my way out?', ['Repayment planner: minimums, Avalanche, Snowball and extra payments', 'Federal repayment plan comparison, including Standard and RAP', 'Refinancing check, with a warning about the federal protections you would lose', 'Saved plans and side-by-side comparison']],
  [BellRing, 'How do I stay on track?', ['Deadline and recertification reminders, shown in the app', 'Federal rule-change alerts, shown in the app']],
] as const;

export default async function ProductPage() {
  const features = (
    <ul className="grid gap-4 sm:grid-cols-3">
      {GROUPS.map(([Icon, question, items]) => (
        <li key={question} className="cp-card p-5">
          <span className="inline-flex rounded-lg bg-[#d8f2a7] p-2 text-[#0a2e25]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
          <h2 className="font-head mt-3 text-xl font-semibold">{question}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#2b3140]">{items.map((item) => <li key={item}>{item}</li>)}</ul>
        </li>
      ))}
    </ul>
  );
  return (
    <CmsPage page={await getContent('page', 'product')} title="What ClearPath does" intro={INTRO} fallback={features}>
      <section aria-labelledby="try" className="mt-12">
        <h2 id="try" className="font-head text-2xl font-semibold">Try it: what does a little extra do?</h2>
        <p className="mb-4 mt-1 text-sm text-[#4a5361]">Sample loans, no account. Change the extra amount and watch the payoff date move.</p>
        <PayoffDemo />
      </section>
      <Link href="/register" className="cp-btn-primary mt-8 inline-flex">See it with my own loans</Link>
      <p className="mt-8 text-sm text-[#55606e]">ClearPath gives estimates from the figures you enter. It is not a lender, a servicer or financial advice, and it does not guarantee any saving or outcome.</p>
    </CmsPage>
  );
}
