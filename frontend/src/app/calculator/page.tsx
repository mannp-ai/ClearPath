import Link from 'next/link';
import type { Metadata } from 'next';
import { SitePage } from '@/components/site';
import { Calculator } from './calculator';

export const metadata: Metadata = { title: 'Education loan EMI calculator with moratorium | ClearPath', description: 'Work out your education loan EMI in rupees, including moratorium interest. No account needed.' };

export default function CalculatorPage() {
  return (
    <SitePage title="Education loan EMI calculator" intro="One loan, three numbers, no account. Nothing you type is sent to us.">
      <Calculator />
      <section className="mt-12 space-y-3" aria-labelledby="how">
        <h2 id="how" className="font-head text-2xl font-semibold">How is an education loan EMI worked out?</h2>
        <p>Your EMI depends on three things: the amount you owe when repayment starts, the interest rate and the number of months. For example, ₹10,00,000 at 11% over 10 years is about ₹13,775 a month.</p>
        <h3 className="font-head pt-2 text-lg font-semibold">What about the moratorium?</h3>
        <p>Interest usually keeps building while you study, and unpaid interest is added to the loan when EMIs begin. Enter the months before your EMIs start and the calculator adds simple interest for them. It assumes the whole loan is paid out on day one, so if your lender releases it in parts, the real figure is lower. <Link href="/blog/moratorium-interest-what-studying-costs" className="font-semibold text-[#0f3d32] underline">See a worked example of moratorium interest</Link>.</p>
      </section>
      <section className="mt-10 text-sm text-[#4a5361]" aria-labelledby="assume">
        <h2 id="assume" className="font-head text-lg font-semibold text-[#0b0f1a]">What this estimate assumes</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>A fixed rate, equal monthly payments and interest charged monthly.</li>
          <li>No fees, no pauses and no extra payments. Moratorium interest is simple, not compounded.</li>
          <li>It is not a federal repayment plan or a quote. Federal plans and private lenders calculate differently.</li>
        </ul>
      </section>
    </SitePage>
  );
}
