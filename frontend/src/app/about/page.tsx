import Link from 'next/link';
import { Calculator, GraduationCap, ShieldCheck } from 'lucide-react';
import { StagePicker } from '@/components/engage';
import { CmsPage, RichText } from '@/components/site';
import { contentMetadata, getContent, listContent, mediaUrl } from '@/lib/cms';

const INTRO = 'ClearPath helps people repaying student loans see what their choices could cost before they make them.';
export const generateMetadata = () => contentMetadata('page', 'about', 'About', INTRO);

const PRINCIPLES = [
  [Calculator, 'Numbers before decisions', 'Compare payments, payoff dates and total interest side by side, from the figures you enter.'],
  [GraduationCap, 'Plain words', 'Lessons written for someone meeting these ideas for the first time.'],
  [ShieldCheck, 'Straight about limits', 'We are not a lender or a servicer. Estimates are estimates, and we say what they assume.'],
] as const;

// Default About text, in the same simple format the admin editor uses. Publishing the page "about" replaces it.
// Only verifiable facts belong here: no figures, awards, certifications or partners until they are real.
const COMPANY = `## Who we are
ClearPath is an online planning and learning tool for people with education loans. We work in financial education for students and graduates, and we are running our first student pilot in India.

ClearPath is not a bank, lender or loan servicer. We help you understand a loan; your lender holds it.

## Our story and journey
A student loan is often the first big money decision someone makes, usually before anyone has explained how it works. Interest can build while you study, and the difference between two repayment choices is hard to see from a statement. ClearPath was built to make that difference visible.

- November 2026: development begins.
- December 2026: repayment calculator, lessons and public reviews go online.
- December 2026: student pilot and student pricing open in India.

## Our mission
To help students and graduates see what each repayment choice could cost, in plain words, before they make it.

## Our vision
A day when nobody takes or repays an education loan without understanding what it will cost them.`;

const OFFER = `## What we do
- [Loan calculator](/calculator): payments, payoff date and total interest from the figures you enter.
- Repayment comparisons: see what paying extra, or paying in a different order, changes.
- [Lessons](/learn): loan ideas explained for first-time borrowers.
- US federal plan and refinancing estimates for borrowers who have those loans.
- Pro tools: saved plans, payment reminders and PDF reports. See [Pricing](/pricing).

## Why choose ClearPath
- You see the full cost, not only the monthly payment.
- You can start free, with no card and no bank login.
- We do not sell loans and we do not show advertising.
- Every estimate says what it assumes.`;

const AHEAD = `## Milestones so far
We are a new company, and we list only what has happened.
- A working calculator and repayment planner, free to start.
- A lesson library, a blog and public reviews.
- Student pricing in India, with a 7-day refund.

## How we work
- We start from the questions students actually ask.
- We show the numbers behind a result and state the limits.
- We collect only what the service needs and protect each account's records.
- We release small improvements, test them and act on feedback.

## Our goals and commitment
- Grow the lessons and articles around Indian education loans.
- Make planning easier on a phone, where most students will use it.
- Improve ClearPath with what pilot students tell us.
- Keep answering users honestly, including when the answer is that we do not know.`;

const TEAM = [
  ['Patel Mann Nishantbhai', 'Senior Developer Engineer'],
  ['Vihol Divyarajsinh Vijenderasinh', 'Senior Developer Engineer'],
  ['Sumit R Vishwakarma', 'Marketing'],
  ['Radhika T', 'Human Resources'],
] as const;

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default async function AboutPage() {
  // People published in the admin panel replace the built-in list.
  const published = await listContent('team');
  const team = published?.length
    ? published.map((p) => ({ name: p.title, role: p.summary, image: p.image }))
    : TEAM.map(([name, role]) => ({ name: name as string, role: role as string, image: '' }));
  const partners = await listContent('partner');
  const page = await getContent('page', 'about');
  const people = (
      <section aria-labelledby="team" className="mt-12 rounded-2xl border border-[#e3ddd0] bg-[#f3efe7] p-6 sm:p-8">
        <h2 id="team" className="font-head text-2xl font-semibold text-[#0b0f1a]">Leadership and team</h2>
        <p className="mt-1 text-sm text-[#4a5361]">The people building and supporting ClearPath.</p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {team.map(({ name, role, image }) => (
            <li key={name} className="cp-card flex items-center gap-4 border-[#d5ded9] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- files are served by our API, already size-limited on upload
                <img src={mediaUrl(image)} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0f3d32] font-head text-sm font-semibold text-[#d8f2a7]">
                  {initials(name)}
                </span>
              )}
              <div className="min-w-0">
                <h3 className="font-head text-base font-semibold text-[#0b0f1a]">{name}</h3>
                <span className="mt-1.5 inline-block rounded-full bg-[#d8f2a7] px-2.5 py-0.5 text-xs font-semibold text-[#0a2e25]">{role}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>
  );
  const story = (
    <>
      <RichText source={COMPANY} />
      <h2 className="font-head mt-10 text-2xl font-semibold text-[#0b0f1a]">Our values</h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-3">
        {PRINCIPLES.map(([Icon, title, text]) => (
          <li key={title} className="cp-card p-5">
            <span className="inline-flex rounded-lg bg-[#d8f2a7] p-2 text-[#0a2e25]"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <h3 className="font-head mt-3 text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-[#4a5361]">{text}</p>
          </li>
        ))}
      </ul>
      <div className="mt-10"><RichText source={OFFER} /></div>
      {people}
      <div className="mt-10"><RichText source={AHEAD} /></div>
    </>
  );
  return (
    <CmsPage page={page} title="About ClearPath" intro={INTRO} fallback={story}>
      {page !== undefined && people}
      {!!partners?.length && (
        <section aria-labelledby="partners" className="mt-12">
          <h2 id="partners" className="font-head text-2xl font-semibold text-[#0b0f1a]">Our partners</h2>
          <ul className="mt-5 flex flex-wrap items-center gap-6">
            {partners.map((p) => (
              <li key={p.slug}>
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element -- files are served by our API, already size-limited on upload
                  <img src={mediaUrl(p.image)} alt={p.title} className="h-12 w-auto" />
                ) : p.title}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-10"><StagePicker /></div>
      <section aria-labelledby="cta" className="mt-12 rounded-2xl bg-[#0f3d32] p-6 text-white sm:p-8">
        <h2 id="cta" className="font-head text-2xl font-semibold">Let&rsquo;s build something great together</h2>
        <p className="mt-2 max-w-xl text-[#dbe7e2]">Try the calculator, or tell us what would make your loan easier to understand.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/calculator" className="rounded-lg bg-[#d8f2a7] px-4 py-2.5 font-semibold text-[#0a2e25]">Try the calculator</Link>
          <Link href="/contact" className="rounded-lg border border-white/50 px-4 py-2.5 font-semibold">Contact Us</Link>
        </div>
      </section>
    </CmsPage>
  );
}
