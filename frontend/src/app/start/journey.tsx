'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { monthlyPayment, payOff } from '@/lib/learnMath';

// Rough answers on purpose: nobody needs their exact figures to get a first date.
// lo/hi are the ends of each range (0 = open); mid is what the date and savings are worked out on.
const AMOUNTS = [
  { label: 'Up to ₹5 lakh', lo: 0, mid: 350_000, hi: 500_000 },
  { label: '₹5 to 10 lakh', lo: 500_000, mid: 750_000, hi: 1_000_000 },
  { label: '₹10 to 20 lakh', lo: 1_000_000, mid: 1_500_000, hi: 2_000_000 },
  { label: 'Above ₹20 lakh', lo: 2_000_000, mid: 2_500_000, hi: 0 },
];
// Months until EMIs start (course left plus a typical six months after it).
const ENDS = [['Already over', 6], ['Within a year', 18], ['In 2 years', 30], ['3 years or more', 42]] as const;
const PAYS = [30_000, 50_000, 80_000];
const EXTRAS = [1_000, 2_000, 5_000];
const RATE = 10.5;
const YEARS = 10;

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function Choices<T>({ label, options, value, onPick, columns }: { label: string; options: ReadonlyArray<readonly [string, T]>; value: T; onPick: (v: T) => void; columns: 2 | 3 }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className={`grid gap-2 ${columns === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {options.map(([text, v]) => (
          <button key={text} type="button" aria-pressed={value === v} className={value === v ? 'cp-btn-primary' : 'cp-btn-secondary'} onClick={() => onPick(v)}>{text}</button>
        ))}
      </div>
    </fieldset>
  );
}

export function Journey() {
  const [step, setStep] = useState(0);
  const [amount, setAmount] = useState(1);
  const [wait, setWait] = useState<number>(18);
  const [pay, setPay] = useState(50_000);
  const [extra, setExtra] = useState(2_000);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  // Each new screen starts at its heading, for keyboard and screen-reader users too.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);
  const go = (next: number) => { moved.current = true; setStep(next); };

  const range = AMOUNTS[amount];
  const owed = (a: number) => a * (1 + (RATE * wait) / 1200); // simple interest until EMIs start
  const emi = (a: number) => monthlyPayment(owed(a), RATE, YEARS);
  const plan = payOff(owed(range.mid), RATE, emi(range.mid) + (step === 2 ? extra : 0))!;
  const base = payOff(owed(range.mid), RATE, emi(range.mid))!;
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + wait + plan.months, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' });
  const emiText = !range.lo ? `up to ${rupees(emi(range.hi))}` : !range.hi ? `${rupees(emi(range.lo))} or more` : `${rupees(emi(range.lo))} to ${rupees(emi(range.hi))}`;
  const per100 = (a: number) => Math.round((emi(a) / pay) * 100);
  const share = range.lo && per100(range.lo) >= 100 ? 'more than your whole pay'
    : !range.lo ? `up to ₹${per100(range.hi)} of every ₹100`
    : range.hi && per100(range.hi) < 100 ? `₹${per100(range.lo)} to ₹${per100(range.hi)} of every ₹100`
    : `₹${per100(range.lo)} or more of every ₹100`;

  const title = 'font-head text-3xl font-semibold text-[#0f3d32] outline-none sm:text-4xl';

  return (
    <div className="space-y-6">
      {step > 0 && <button type="button" onClick={() => go(step - 1)} className="inline-flex min-h-11 items-center text-sm font-medium text-[#0f3d32] underline-offset-4 hover:underline">Back</button>}

      {step === 0 && (
        <>
          <div>
            <h1 ref={heading} tabIndex={-1} className={title}>Your loan has a last day.</h1>
            <p className="mt-2 text-[#4a5361]">Answer two questions to find yours. No sign-up needed.</p>
          </div>
          <Choices label="Roughly how much is your loan?" columns={2} value={amount} onPick={setAmount} options={AMOUNTS.map((a, i) => [a.label, i] as const)} />
          <Choices label="When does your course end?" columns={2} value={wait} onPick={setWait} options={ENDS} />
          <button type="button" className="cp-btn-primary w-full" onClick={() => go(1)}>Show my last EMI</button>
        </>
      )}

      {step === 1 && (
        <>
          <div>
            <p className="text-[#4a5361]">Your last EMI would be around</p>
            <h1 ref={heading} tabIndex={-1} className="font-head mt-1 text-5xl font-semibold text-[#0f3d32] outline-none">{lastDay}</h1>
            <p className="mt-3">Your EMI would be <strong>{emiText}</strong> a month.</p>
          </div>
          <Choices label="Guess your first monthly pay" columns={3} value={pay} onPick={setPay} options={PAYS.map((p) => [rupees(p), p] as const)} />
          <p role="status" className="rounded-lg bg-[#eef8dc] p-3">Your EMI could take <strong>{share}</strong> you earn.</p>
          <button type="button" className="cp-btn-primary w-full" onClick={() => go(2)}>Finish sooner</button>
        </>
      )}

      {step === 2 && (
        <>
          <div role="status">
            <p className="text-[#4a5361]">Your new last EMI</p>
            <h1 ref={heading} tabIndex={-1} className="font-head mt-1 text-5xl font-semibold text-[#0f3d32] outline-none">{lastDay}</h1>
            <p className="mt-3"><strong>{base.months - plan.months} months sooner</strong>, saving about {rupees(base.total - plan.total)} in interest.</p>
          </div>
          <Choices label="Pay a little more each month" columns={3} value={extra} onPick={setExtra} options={EXTRAS.map((x) => [rupees(x), x] as const)} />
          <div aria-hidden="true" className="grid grid-cols-12 gap-1.5">
            {Array.from({ length: YEARS * 12 }, (_, i) => <span key={i} className={`h-3 rounded-sm ${i < plan.months ? 'bg-[#0f3d32]' : 'bg-[#a5d24a]'}`} />)}
          </div>
          <p className="text-sm text-[#55606e]">Each block is one month of EMI. Green blocks are months you get back.</p>
          <Link href="/register" className="cp-btn-primary w-full">Save my plan</Link>
          <p className="text-center text-sm text-[#55606e]">Free to start. No card and no bank linking.</p>
        </>
      )}

      <p className="text-xs text-[#55606e]">A rough estimate at {RATE}% over {YEARS} years, using the middle of your range for dates and savings. Not a quote. Your lender’s terms may differ.</p>
    </div>
  );
}
