import Link from 'next/link';
import { Check } from 'lucide-react';
import { PayoffDemo } from '@/components/payoff-demo';
import { ProductTabs } from '@/components/product-tabs';
import { RichText } from '@/components/site';
import { Slider } from '@/components/slider';
import { getContent, listContent, mediaUrl } from '@/lib/cms';

const wrap = 'mx-auto w-full max-w-6xl px-4 sm:px-6';

const STEPS = [
  ['Find your loan details', 'Each balance, interest rate and EMI, from your statement or your lender’s app.'],
  ['Type them in', 'Create a free account. No bank login and no credit check.'],
  ['Compare and decide', 'Try extra amounts above your EMI and check a refinance rate.'],
];

const TRUST = ['Not a lender', 'No bank login', 'No credit check', 'Download or delete your data any time'];

const CHECKS = ['Any interest subsidy you get now', 'Your tax deduction under Section 80E', 'Concessions from your current lender', 'Processing and prepayment charges'];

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
            <Link href="/start" className="cp-btn-lime mt-6 w-full sm:mt-8 sm:w-auto">Find my last EMI</Link>
          </div>
          <PayoffDemo />
        </div>
      </section>

      <ul aria-label="What we never ask for" className={`${wrap} flex flex-wrap justify-center gap-x-8 gap-y-2 py-5 text-sm font-medium text-[#2b3140]`}>
        {TRUST.map((item) => <li key={item} className="flex items-center gap-2"><Check className="h-4 w-4 text-[#0f3d32]" aria-hidden="true" />{item}</li>)}
      </ul>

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

      {/* The signed-in plan panel, filled with the same made-up sample loans as the example above. */}
      <section aria-labelledby="after" className="py-16 lg:py-20">
        <div className={`${wrap} grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]`}>
          <div>
            <h2 id="after" className="font-editorial text-3xl sm:text-4xl">What you see after you sign up</h2>
            <p className="mt-4 max-w-md text-lg text-[#4a5361]">One clear instruction: what to pay this month, which loan gets the extra, and when you finish.</p>
          </div>
          <figure>
            <div className="rounded-3xl bg-[#0f3d32] p-6 text-white shadow-[0_30px_60px_-30px_rgba(15,61,50,0.5)] sm:p-9">
              <p className="text-sm font-semibold text-[#d8f2a7]">Your plan</p>
              <p className="font-head mt-2 text-4xl font-semibold tabular-nums text-[#d8f2a7] sm:text-5xl">Pay ₹20,970 a month</p>
              <p className="mt-2 text-[#d5e2dc]">That is every minimum, plus ₹2,000 extra on <strong className="text-white">NBFC loan</strong> (your highest rate, 12.5%).</p>
              <dl className="mt-5 grid gap-4 border-t border-white/20 pt-4 sm:grid-cols-2">
                <div><dt className="text-sm text-[#d5e2dc]">Debt-free date</dt><dd className="font-head text-2xl font-semibold">May 2035</dd></div>
                <div><dt className="text-sm text-[#d5e2dc]">Time to pay off</dt><dd className="font-head text-2xl font-semibold">8 years 5 months</dd></div>
              </dl>
            </div>
            <figcaption className="mt-3 text-sm text-[#55606e]">An example with made-up loans.</figcaption>
          </figure>
        </div>
      </section>

      <section className="bg-[#f3efe7] py-16 lg:py-20">
        <div className={`${wrap} grid gap-10 lg:grid-cols-2 lg:items-center`}>
          <div>
            <h2 className="font-editorial text-3xl sm:text-4xl">Before you move your education loan</h2>
            <p className="mt-4 max-w-md text-lg text-[#4a5361]">
              A lower rate can look like an easy win. Ask both lenders about these first, because a switch can change what you get and what you pay.
            </p>
          </div>
          <ul className="grid gap-px overflow-hidden rounded-2xl bg-[#e3ddd0] sm:grid-cols-2">
            {CHECKS.map((item) => (
              <li key={item} className="bg-white p-5 text-lg font-semibold">{item}</li>
            ))}
          </ul>
        </div>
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

      <section className="cp-lines bg-[#0f3d32] py-16 text-center text-white">
        <div className={wrap}>
          <h2 className="font-editorial text-3xl sm:text-4xl">See your own debt-free date</h2>
          <p className="mx-auto mt-3 max-w-md text-[#d5ded9]">Have your balances, rates and minimum payments ready.</p>
          <Link href="/start" className="cp-btn-lime mt-7">Find my last EMI</Link>
          <p className="mt-4"><Link href="/faqs" className="inline-flex min-h-11 items-center text-sm text-[#d5ded9] underline underline-offset-4">Read common questions</Link></p>
        </div>
      </section>
    </main>
  );
}
