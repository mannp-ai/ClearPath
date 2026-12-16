import Link from 'next/link';
import { Check } from 'lucide-react';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

const INTRO = 'Everything below is free for students and graduates. No card is needed.';
export const generateMetadata = () => contentMetadata('page', 'product', 'Product', INTRO);

const FEATURES = [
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

export default async function ProductPage() {
  const list = (
    <ul className="cp-card space-y-3 p-6 sm:p-8">
      {FEATURES.map((item) => <li key={item} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />{item}</li>)}
    </ul>
  );
  return (
    <CmsPage page={await getContent('page', 'product')} title="What ClearPath does" intro={INTRO} fallback={list}>
      <Link href="/register" className="cp-btn-primary mt-8 inline-flex">Create a free account</Link>
      <p className="mt-8 text-sm text-[#55606e]">ClearPath gives estimates from the figures you enter. It is not a lender, a servicer or financial advice, and it does not guarantee any saving or outcome.</p>
    </CmsPage>
  );
}
