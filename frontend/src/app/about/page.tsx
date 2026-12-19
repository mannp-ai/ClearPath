import Link from 'next/link';
import { Calculator, GraduationCap, ShieldCheck } from 'lucide-react';
import { StagePicker } from '@/components/engage';
import { LoanYears } from '@/components/loan-years';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent, listContent, mediaUrl } from '@/lib/cms';

const INTRO = 'ClearPath shows students in plain words what an education loan will cost, before they decide. We are not a bank or a lender.';
export const generateMetadata = () => contentMetadata('page', 'about', 'About', INTRO);

const PRINCIPLES = [
  [Calculator, 'Numbers before decisions', 'See payments, payoff dates and total interest side by side.'],
  [GraduationCap, 'Plain words', 'Written for someone meeting these ideas for the first time.'],
  [ShieldCheck, 'Straight about limits', 'Estimates are estimates, and we say what they assume.'],
] as const;

// Short on purpose: people scan an About page. Only verifiable facts, no invented figures or partners.
const JOURNEY = [
  ['November 2026', 'We start building.'],
  ['December 2026', 'The calculator, lessons, blog and reviews go online.'],
  ['December 2026', 'Our student pilot opens in India, with a 7-day refund on Pro.'],
];
const QUESTIONS = [
  ['What will I pay each month?', 'Loan calculator', '/calculator'],
  ['What does this word on my loan mean?', 'Short lessons', '/learn'],
  ['Can I save my plan and get reminders?', 'Pro tools', '/pricing'],
  ['What can ClearPath do for US loans?', 'Federal plan and refinancing estimates', '/product'],
];
const DIFFERENCE = [
  ['A monthly amount', 'The total you will pay back'],
  ['One plan', 'Your choices side by side'],
  ['Banking terms', 'Plain words'],
  ['A sales pitch', 'No loans sold, no ads'],
];
const MORE = [
  ['How we work', ['We start from questions students ask.', 'We show what each estimate assumes.', 'We collect only what the service needs.', 'We ship small improvements and act on feedback.']],
  ['Where we are going', ['More lessons on Indian education loans.', 'Easier planning on a phone.', 'Changes shaped by our pilot students.', 'Honest answers, including "we do not know".']],
] as const;
const H = 'font-head text-2xl font-semibold text-[#0b0f1a]';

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
      <section aria-labelledby="team" className="rounded-2xl border border-[#e3ddd0] bg-[#f3efe7] p-6 sm:p-8">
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
    <div className="space-y-14">
      <section aria-labelledby="journey">
        <h2 id="journey" className={H}>Our journey so far</h2>
        <p className="mt-2 max-w-xl text-[#4a5361]">A loan is often the first big money decision someone makes, usually before anyone explains it. So we built the explanation.</p>
        <ol className="mt-6 grid border-l-2 border-[#0f3d32] sm:grid-cols-3 sm:border-l-0 sm:border-t-2">
          {JOURNEY.map(([when, what]) => (
            <li key={what} className="relative py-3 pl-6 sm:pb-0 sm:pl-0 sm:pr-4 sm:pt-6">
              <span aria-hidden="true" className="absolute -left-[9px] top-4 h-4 w-4 rounded-full border-2 border-[#0f3d32] bg-[#d8f2a7] sm:-top-[9px] sm:left-0" />
              <h3 className="font-head font-semibold">{when}</h3>
              <p className="mt-1 text-sm text-[#4a5361]">{what}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-8 sm:grid-cols-2">
        <section aria-labelledby="mission">
          <h2 id="mission" className="font-semibold text-[#0f3d32]">Our mission</h2>
          <p className="font-head mt-2 text-2xl leading-snug">Show what each repayment choice costs, before you make it.</p>
        </section>
        <section aria-labelledby="vision">
          <h2 id="vision" className="font-semibold text-[#0f3d32]">Our vision</h2>
          <p className="font-head mt-2 text-2xl leading-snug">Nobody repays a loan they do not understand.</p>
        </section>
      </div>

      <section aria-labelledby="do">
        <h2 id="do" className={H}>What do you want to know?</h2>
        <ul className="mt-4 border-t border-[#d5ded9]">
          {QUESTIONS.map(([question, answer, href]) => (
            <li key={question} className="border-b border-[#d5ded9]">
              <Link href={href} className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-lg px-3 py-4 transition-colors hover:bg-[#eef8dc]">
                <span className="font-head text-lg font-semibold">{question}</span>
                <span className="text-sm font-semibold text-[#0f3d32] underline-offset-4 group-hover:underline">{answer}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="why">
        <h2 id="why" className={H}>Why choose ClearPath</h2>
        <table className="mt-4 w-full border-separate border-spacing-y-1 text-left text-sm sm:text-base">
          <thead>
            <tr><th scope="col" className="w-1/2 px-3 py-2 font-semibold text-[#55606e]">You usually get</th><th scope="col" className="rounded-t-lg bg-[#0f3d32] px-3 py-2 font-semibold text-[#d8f2a7]">With ClearPath</th></tr>
          </thead>
          <tbody>
            {DIFFERENCE.map(([usual, ours]) => (
              <tr key={ours}><td className="px-3 py-3 text-[#55606e]">{usual}</td><td className="bg-[#eef8dc] px-3 py-3 font-semibold">{ours}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="values">
        <h2 id="values" className={H}>Our values</h2>
        <ul className="mt-4 grid gap-6 sm:grid-cols-3">
          {PRINCIPLES.map(([Icon, title, text]) => (
            <li key={title}>
              <Icon className="h-6 w-6 text-[#0f3d32]" aria-hidden="true" />
              <h3 className="font-head mt-2 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-[#4a5361]">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {people}

      <div className="space-y-3">
        {MORE.map(([title, points]) => (
          <details key={title} className="cp-card group p-5">
            <summary className="font-head cursor-pointer text-lg font-semibold">{title}</summary>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[#4a5361]">{points.map((point) => <li key={point}>{point}</li>)}</ul>
          </details>
        ))}
      </div>
    </div>
  );
  return (
    <CmsPage page={page} title="About ClearPath" intro={INTRO} fallback={<><div className="mb-14"><LoanYears /></div>{story}</>}>
      {page !== undefined && <div className="mt-12">{people}</div>}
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
