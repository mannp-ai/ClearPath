'use client';

// About page demo: each block is a year of paying. Adding a little each month switches years off.
import { useState } from 'react';
import { monthlyPayment, payOff } from '@/lib/learnMath';

const LOAN = 1_000_000;
const RATE = 11;
const BASE = monthlyPayment(LOAN, RATE, 10);
const USUAL = payOff(LOAN, RATE, BASE)!;
const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const span = (months: number) => [Math.floor(months / 12) && `${Math.floor(months / 12)} years`, months % 12 && `${months % 12} months`].filter(Boolean).join(' ');

export function LoanYears() {
  const [extra, setExtra] = useState(0);
  const plan = payOff(LOAN, RATE, BASE + extra)!;
  return (
    <section aria-labelledby="try" className="rounded-2xl bg-[#0f3d32] p-6 text-white sm:p-8">
      <h2 id="try" className="font-head text-2xl font-semibold sm:text-3xl">Borrow {rupees(LOAN)} at {RATE}%. How long will you be paying?</h2>
      <div aria-hidden="true" className="mt-6 grid grid-cols-10 gap-1 sm:gap-2">
        {Array.from({ length: 10 }, (_, year) => {
          const filled = Math.max(0, Math.min(1, plan.months / 12 - year));
          return (
            <div key={year} className="relative h-16 overflow-hidden rounded-md bg-white/10 sm:h-24">
              <div className="absolute inset-x-0 bottom-0 bg-[#d8f2a7] transition-[height] duration-500 motion-reduce:transition-none" style={{ height: `${filled * 100}%` }} />
              <span className={`absolute inset-x-0 bottom-1 text-center text-xs font-semibold ${filled > 0.25 ? 'text-[#0a2e25]' : 'text-white/70'}`}>{year + 1}</span>
            </div>
          );
        })}
      </div>
      <label htmlFor="extra" className="mt-6 block font-semibold">Pay {rupees(extra)} extra each month</label>
      <input id="extra" type="range" min={0} max={10000} step={500} value={extra} onChange={(e) => setExtra(Number(e.target.value))} aria-valuetext={`${rupees(extra)} extra, paid off in ${span(plan.months)}`} className="mt-2 h-8 w-full cursor-pointer accent-[#d8f2a7]" />
      <p aria-live="polite" className="font-head mt-4 text-xl">
        {extra === 0
          ? <>Paid off in {span(plan.months)}, with {rupees(plan.interest)} in interest. Move the slider.</>
          : <>Paid off in {span(plan.months)}. You keep <strong className="text-[#d8f2a7]">{rupees(USUAL.interest - plan.interest)}</strong> that would have gone to interest.</>}
      </p>
      <p className="mt-3 text-sm text-[#dbe7e2]">Example only: monthly payment {rupees(BASE)} over 10 years, fixed rate, no fees.</p>
    </section>
  );
}
