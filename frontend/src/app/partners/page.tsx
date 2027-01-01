import type { Metadata } from 'next';
import Link from 'next/link';
import { LOAD_FAILED, Notice, Picture, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Partners | ClearPath', description: 'For colleges, scholarship trusts and placement cells in India that want students to understand education loan repayment before the first EMI.' };

const WHO = [
  ['Colleges and universities', 'Help final-year students understand repayment before the first EMI is due.'],
  ['Scholarship and education trusts', 'Give the students you support a clear view of any loan alongside your funding.'],
  ['Student counsellors and placement cells', 'Add loan planning to the conversation about a first salary.'],
];

export default async function PartnersPage() {
  const partners = await listContent('partner');
  return (
    <SitePage title="Partners" intro="We want to work with the people students already turn to before they borrow and repay.">
      {partners === null ? <Notice>{LOAD_FAILED}</Notice> : partners.length === 0 ? (
        <dl className="border-t border-[#d5ded9]">
          {WHO.map(([who, why]) => (
            <div key={who} className="grid gap-2 border-b border-[#d5ded9] py-7 sm:grid-cols-2 sm:gap-10">
              <dt className="font-head text-2xl font-semibold leading-snug text-[#0f3d32]">{who}</dt>
              <dd className="max-w-md text-[#4a5361]">{why}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-3">
          {partners.map((p) => (
            <li key={p._id} className="cp-card flex flex-col p-6">
              <Picture item={p} className="h-14 w-auto self-start object-contain" />
              <h2 className="font-head mt-4 text-lg font-semibold">{p.title}</h2>
              <p className="mt-2 flex-1 text-sm text-[#4a5361]">{p.summary}</p>
              {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-6 text-sm font-semibold underline">Visit {p.title}</a>}
            </li>
          ))}
        </ul>
      )}
      <section aria-labelledby="join" className="mt-12 rounded-2xl bg-[#0f3d32] p-6 text-white sm:p-8">
        <h2 id="join" className="font-head text-2xl font-semibold">Become our first partner</h2>
        <p className="mt-2 max-w-xl text-[#dbe7e2]">Tell us about your students and what they find hardest about their loans.</p>
        <Link href="/contact" className="mt-5 inline-flex rounded-lg bg-[#d8f2a7] px-4 py-2.5 font-semibold text-[#0a2e25]">Contact Us</Link>
      </section>
    </SitePage>
  );
}
