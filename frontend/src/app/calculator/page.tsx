import type { Metadata } from 'next';
import { SitePage } from '@/components/site';
import { Calculator } from './calculator';

export const metadata: Metadata = { title: 'Student loan calculator | ClearPath', description: 'Estimate a monthly student loan payment and total cost. No account needed.' };

export default function CalculatorPage() {
  return (
    <SitePage title="What would this loan cost?" intro="One loan, three numbers, no account. Nothing you type is sent to us.">
      <Calculator />
      <section className="mt-10 text-sm text-[#4a5361]" aria-labelledby="assume">
        <h2 id="assume" className="font-head text-lg font-semibold text-[#0b0f1a]">What this estimate assumes</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>A fixed rate, equal monthly payments starting now, and interest charged monthly.</li>
          <li>No fees, no interest built up while studying, no pauses and no extra payments.</li>
          <li>It is not a federal repayment plan or a quote. Federal plans and private lenders calculate differently.</li>
        </ul>
      </section>
    </SitePage>
  );
}
