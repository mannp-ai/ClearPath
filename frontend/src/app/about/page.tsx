import Link from 'next/link';
import { Calculator, GraduationCap, ShieldCheck } from 'lucide-react';
import { StagePicker } from '@/components/engage';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

const INTRO = 'ClearPath helps people repaying student loans see what their choices could cost before they make them.';
export const generateMetadata = () => contentMetadata('page', 'about', 'About', INTRO);

const PRINCIPLES = [
  [Calculator, 'Numbers before decisions', 'Compare payments, payoff dates and total interest side by side, from the figures you enter.'],
  [GraduationCap, 'Plain words', 'Lessons written for someone meeting these ideas for the first time.'],
  [ShieldCheck, 'Straight about limits', 'We are not a lender or a servicer. Estimates are estimates, and we say what they assume.'],
] as const;

export default async function AboutPage() {
  // Shown until an editor publishes the About page.
  const story = (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-3 text-lg text-[#2b3140]">
        <p>A student loan is often the first big money decision someone makes, usually before anyone has explained how it works.</p>
        <p>ClearPath is free to start for students and graduates. It shows what each choice could cost, so you can pick with your eyes open.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {PRINCIPLES.map(([Icon, title, text]) => (
          <li key={title} className="cp-card p-5">
            <span className="inline-flex rounded-lg bg-[#d8f2a7] p-2 text-[#0a2e25]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <h2 className="font-head mt-3 text-lg font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-[#4a5361]">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <CmsPage page={await getContent('page', 'about')} title="About ClearPath" intro={INTRO} fallback={story}>
      <div className="mt-10"><StagePicker /></div>
      <p className="mt-8 text-sm">Questions? <Link href="/contact" className="font-semibold underline">Customer support</Link>.</p>
    </CmsPage>
  );
}
