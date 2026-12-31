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
  const monthYear = (after: number) => new Date(now.getFullYear(), now.getMonth() + after, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' });
  const lastDay = monthYear(wait + plan.months);
  const emiText = !range.lo ? `up to ${rupees(emi(range.hi))}` : !range.hi ? `${rupees(emi(range.lo))} or more` : `${rupees(emi(range.lo))} to ${rupees(emi(range.hi))}`;
  const per100 = (a: number) => Math.round((emi(a) / pay) * 100);
  // Rupees out of every 100 earned: surely the EMI (low), and possibly (high). An open top range has no high.
  const low = range.lo ? per100(range.lo) : 0;
  const high = range.hi ? per100(range.hi) : low;
  const share = low >= 100 ? 'more than your whole pay'
    : !range.lo ? `up to ₹${high}` : !range.hi ? `₹${low} or more` : `₹${low} to ₹${high}`;

  const title = 'font-head text-3xl font-semibold text-[#0f3d32] sm:text-4xl';

  return (
    <div className="space-y-6">
      {step > 0 && <button type="button" onClick={() => go(step - 1)} className="inline-flex min-h-11 items-center text-sm font-medium text-[#0f3d32] underline-offset-4 hover:underline">Back</button>}

      {step === 0 && (
        <>
          <div>
            <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className={title}>Your loan has a last day.</h1>
            <p className="mt-2 text-[#4a5361]">Answer two questions to find yours. No sign-up needed.</p>
          </div>
          <Choices label="Roughly how much is your loan?" columns={2} value={amount} onPick={setAmount} options={AMOUNTS.map((a, i) => [a.label, i] as const)} />
          <Choices label="When does your course end?" columns={2} value={wait} onPick={setWait} options={ENDS} />
          <button type="button" className="cp-btn-primary w-full" onClick={() => go(1)}>Show my last EMI</button>
        </>
      )}

      {step === 1 && (
        <>
          <div className="rounded-3xl bg-[#0f3d32] p-6 text-white sm:p-8">
            <p className="text-sm text-[#d5e2dc]">Your last EMI, around</p>
            <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className="font-head text-5xl font-semibold text-[#d8f2a7] sm:text-6xl">{lastDay}</h1>
            <div aria-hidden="true" className="mt-4 flex h-3 overflow-hidden rounded-full">
              <span className="bg-[#5f8f7b]" style={{ flexGrow: wait }} />
              <span className="bg-[#d8f2a7]" style={{ flexGrow: plan.months }} />
            </div>
            <dl className="mt-2 flex justify-between gap-2 text-xs text-[#b9cfc5]">
              <div><dt>Today</dt><dd className="font-semibold text-white">{monthYear(0)}</dd></div>
              <div className="text-center"><dt>EMIs start</dt><dd className="font-semibold text-white">{monthYear(wait)}</dd></div>
              <div className="text-right"><dt>Done</dt><dd className="font-semibold text-white">{lastDay}</dd></div>
            </dl>
            <p className="mt-4 border-t border-white/15 pt-3 text-sm text-[#d5e2dc]">Every month you pay<strong className="block text-xl text-white">{emiText}</strong></p>
          </div>
          <Choices label="Guess your first monthly pay" columns={3} value={pay} onPick={setPay} options={PAYS.map((p) => [rupees(p), p] as const)} />
          <div className="cp-card flex items-center gap-4 p-5">
            <div aria-hidden="true" className="grid w-32 shrink-0 grid-cols-10 gap-0.5">
              {Array.from({ length: 100 }, (_, i) => <span key={i} className={`aspect-square rounded-[2px] ${i < low ? 'bg-[#0f3d32]' : i < high ? 'bg-[#6f9a45]' : 'bg-[#e4efd2]'}`} />)}
            </div>
            <p role="status" className="text-sm">{low >= 100 ? 'Your EMI could be' : 'Out of every ₹100 you earn'}<strong className="block text-2xl text-[#0f3d32]">{share}</strong>{low >= 100 ? '' : 'goes to your EMI.'}</p>
          </div>
          <button type="button" className="cp-btn-primary w-full" onClick={() => go(2)}>Finish sooner</button>
        </>
      )}

      {step === 2 && (
        <>
          <h1 ref={heading} tabIndex={-1} style={{ outline: 'none' }} className={title}>{base.months - plan.months} months sooner</h1>
          <Choices label="Pay this much extra each month" columns={3} value={extra} onPick={setExtra} options={EXTRAS.map((x) => [rupees(x), x] as const)} />
          <div role="status" className="space-y-4 rounded-3xl bg-[#0f3d32] p-6 text-white sm:p-8">
            {([['EMI only', base.months, 'bg-[#5f8f7b]'], [`With ${rupees(extra)} extra`, plan.months, 'bg-[#d8f2a7]']] as const).map(([label, months, color]) => (
              <div key={label}>
                <p className="flex justify-between text-sm"><span>{label}</span><strong>{monthYear(wait + months)}</strong></p>
                <div aria-hidden="true" className="mt-1 h-4 rounded-full bg-white/10">
                  <div className={`h-4 rounded-full ${color}`} style={{ width: `${(months / base.months) * 100}%` }} />
                </div>
              </div>
            ))}
            <p className="border-t border-white/15 pt-3 text-sm text-[#d5e2dc]">Interest you keep<strong className="block text-3xl text-[#d8f2a7]">about {rupees(base.total - plan.total)}</strong></p>
          </div>
          <Link href="/register" className="cp-btn-primary w-full">Save my plan</Link>
          <p className="text-center text-sm text-[#55606e]">Free to start. No card and no bank linking.</p>
        </>
      )}

      <p className="text-xs text-[#55606e]">A rough estimate at {RATE}% over {YEARS} years, using the middle of your range for dates and savings. Not a quote. Your lender’s terms may differ.</p>
    </div>
  );
}
