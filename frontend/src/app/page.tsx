import Link from 'next/link';
import { PayoffDemo } from '@/components/payoff-demo';
import { ProductTabs } from '@/components/product-tabs';
import { RichText } from '@/components/site';
import { Slider } from '@/components/slider';
import { getContent, listContent, mediaUrl } from '@/lib/cms';
import { QUESTIONS } from '@/lib/faq';

const wrap = 'mx-auto w-full max-w-6xl px-4 sm:px-6';

const STEPS = [
  ['Find your loan details', 'Each balance, interest rate and EMI, from your statement or your lender’s app.'],
  ['Type them in', 'Create a free account. No bank login and no credit check.'],
  ['Compare and decide', 'Try extra amounts above your EMI and check a refinance rate.'],
];

// Real questions, each leading to the page that answers it.
const ASKED = [
  ['How much will my EMI be?', '/calculator'],
  ['Why did my loan grow while I was studying?', '/blog/moratorium-interest-what-studying-costs'],
  ['Which loan should I pay first?', '/blog/avalanche-vs-snowball-which-saves-more'],
  ['Does the new repo rate change my payment?', '/blog/rbi-repo-rate-6-percent-education-loan-emi'],
  ['Can a credit card hurt my score?', '/blog/gen-z-first-credit-card-before-first-emi'],
  ['Is my loan interest tax deductible?', '/blog/education-loan-interest-tax-deduction'],
];

const LOST = ['Income-driven repayment', 'Public Service Loan Forgiveness', 'Federal deferment and forbearance', 'Disability and death discharge'];

export default async function Home() {
  // An announcement administrators can publish as the page with web address "home".
  const note = await getContent('page', 'home');
  // Only what has been published in the admin panel: these two rows stay hidden until then.
  const [reviews, partners] = await Promise.all([listContent('testimonial'), listContent('partner')]);
  return (
    <main>
      {note && (
        <aside aria-label={note.title} className="border-b border-[#d5ded9] bg-[#eef8dc]">
          <div className={`${wrap} py-4`}><h2 className="font-head font-semibold">{note.title}</h2><RichText source={note.body} /></div>
        </aside>
      )}
      <section className="cp-lines overflow-hidden bg-[#0f3d32] text-white">
        {/* Phones get a tighter first screen so the top of the live example is visible without scrolling. */}
        <div className={`${wrap} grid items-center gap-8 py-8 sm:gap-12 sm:py-12 lg:grid-cols-[1fr_1.05fr] lg:py-16`}>
          <div className="cp-rise">
            <h1 className="font-editorial text-[2.125rem] leading-[1.1] sm:text-5xl sm:leading-[1.06] lg:text-[3.5rem]">Know when your education loan will be paid off.</h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-[#d5ded9] sm:mt-6">
              <span className="sm:hidden">Add your education loans to see your debt-free date, and what paying above your EMI changes.</span>
              <span className="hidden sm:inline">ClearPath is a free planning tool. Type in your education loans to see your debt-free date, the interest you will pay, and how paying a little above your EMI changes both.</span>
            </p>
            <Link href="/register" className="cp-btn-lime mt-6 w-full sm:mt-8 sm:w-auto">Check my loans</Link>
            <p className="mt-3 text-sm text-[#c3d3cc] sm:mt-6">Not a lender. No bank linking. No credit check.</p>
          </div>
          <PayoffDemo />
        </div>
      </section>

      <section id="features" className="scroll-mt-16 py-16 lg:py-20">
        <div className={wrap}>
          <h2 className="font-editorial mb-8 text-3xl sm:text-4xl">Three questions it answers</h2>
          <ProductTabs />
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-16 border-y border-[#e5e8ee] bg-white py-12">
        <div className={wrap}>
          <h2 className="font-editorial text-3xl sm:text-4xl">How you use it</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-4">
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d8f2a7] font-semibold tabular-nums text-[#0b0f1a]">{i + 1}</span>
                <div>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-1 text-[#4a5361]">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-[#f3efe7] py-16 lg:py-20">
        <div className={`${wrap} grid gap-10 lg:grid-cols-2 lg:items-center`}>
          <div>
            <h2 className="font-editorial text-3xl sm:text-4xl">Before you refinance federal loans</h2>
            <p className="mt-4 max-w-md text-lg text-[#4a5361]">
              A lower rate can look like an easy win. Moving federal loans to a private lender gives up these protections for good, and ClearPath says so before it shows any saving.
            </p>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-2xl bg-[#e3ddd0] sm:grid-cols-2">
            {LOST.map((item) => (
              <li key={item} className="bg-white p-5 text-lg font-semibold">{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="asked" className="border-t border-[#e5e8ee] bg-white py-16">
        <h2 id="asked" className={`${wrap} font-editorial text-3xl sm:text-4xl`}>What students want to know</h2>
        <Slider label="Common questions" items={ASKED.map(([question, href]) => ({
          key: href,
          content: (
            <Link href={href} className="flex h-full min-h-40 flex-col justify-between rounded-2xl border border-[#d5ded9] bg-[#f3efe7] p-6 transition-colors hover:bg-[#eef8dc]">
              <span className="font-head text-xl font-semibold leading-snug">{question}</span>
              <span className="mt-4 text-sm font-semibold text-[#0f3d32]">Find the answer</span>
            </Link>
          ),
        }))} />
      </section>

      {!!reviews?.length && (
        <section aria-labelledby="said" className="py-16">
          <h2 id="said" className={`${wrap} font-editorial text-3xl sm:text-4xl`}>What students say</h2>
          <Slider label="Reviews" items={reviews.map((r) => ({
            key: r.slug,
            content: (
              <figure className="cp-card flex h-full flex-col p-6">
                <blockquote className="flex-1">{r.body}</blockquote>
                <figcaption className="mt-4 text-sm font-semibold text-[#0f3d32]">{r.authorName}</figcaption>
              </figure>
            ),
          }))} />
        </section>
      )}

      {!!partners?.length && (
        <section aria-labelledby="with" className="border-t border-[#e5e8ee] bg-white py-16">
          <h2 id="with" className={`${wrap} font-editorial text-3xl sm:text-4xl`}>Who we work with</h2>
          <Slider label="Partners" items={partners.map((p) => ({
            key: p.slug,
            content: p.image
              // eslint-disable-next-line @next/next/no-img-element -- files are served by our API, already size-limited on upload
              ? <img src={mediaUrl(p.image)} alt={p.title} className="mx-auto h-14 w-auto object-contain" />
              : <p className="cp-card p-5 text-center font-semibold">{p.title}</p>,
          }))} />
        </section>
      )}

      <section id="questions" className="scroll-mt-16 py-16 lg:py-20">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          <h2 className="font-editorial text-3xl sm:text-4xl">Questions</h2>
          <div className="mt-6 divide-y divide-[#e5e8ee] border-y border-[#e5e8ee]">
            {QUESTIONS.map(([question, answer]) => (
              <details key={question}>
                <summary className="flex min-h-14 cursor-pointer items-center py-3 text-lg font-semibold">{question}</summary>
                <p className="pb-5 text-[#4a5361]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="cp-lines bg-[#0f3d32] py-16 text-center text-white">
        <div className={wrap}>
          <h2 className="font-editorial text-3xl sm:text-4xl">See your own debt-free date</h2>
          <p className="mx-auto mt-3 max-w-md text-[#d5ded9]">Have your balances, rates and minimum payments ready.</p>
          <Link href="/register" className="cp-btn-lime mt-7">Check my loans</Link>
        </div>
      </section>
    </main>
  );
}
