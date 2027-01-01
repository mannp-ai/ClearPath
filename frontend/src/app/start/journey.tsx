'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CARRY_KEY } from '@/lib/calculator';
import { monthlyPayment, payOff } from '@/lib/learnMath';

// Rough answers on purpose: nobody needs their exact figures to get a useful first answer.
// lo/hi are the ends of each range (0 = open); mid is what the dates and savings are worked out on.
const AMOUNTS = [
  { label: 'Up to ₹5 lakh', lo: 0, mid: 350_000, hi: 500_000 },
  { label: '₹5 to 10 lakh', lo: 500_000, mid: 750_000, hi: 1_000_000 },
  { label: '₹10 to 20 lakh', lo: 1_000_000, mid: 1_500_000, hi: 2_000_000 },
  { label: 'Above ₹20 lakh', lo: 2_000_000, mid: 2_500_000, hi: 0 },
];
// Typical rates by lender, only to start from.
const RATES = [['Public bank', 9.5], ['Private bank', 11], ['NBFC', 12.5]] as const;
// Months until EMIs start (course left plus a typical six months after it).
const ENDS = [['Already over', 6], ['Within a year', 18], ['In 2 years', 30], ['3 years or more', 42]] as const;
const EXTRAS = [1_000, 2_000, 5_000];
const INCOMES = [['Up to ₹4.5 lakh', 'low'], ['₹4.5 to 8 lakh', 'mid'], ['Above ₹8 lakh', 'high']] as const;
const YEARS = 10;

// Scheme limits as written in the subsidy lesson; change both together.
const SCHEMES = {
  low: 'You may qualify for CSIS: the government can pay the whole interest until EMIs start, on up to ₹10 lakh, for approved technical or professional courses.',
  mid: 'You may qualify for PM Vidyalaxmi’s 3% interest help until EMIs start, on up to ₹10 lakh, at listed institutions. Places are limited each year.',
  high: 'These two interest schemes are for family income up to ₹8 lakh. The tax deduction below can still help.',
};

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

// One screen: three taps at the top change everything below straight away.
export function Journey() {
  const [amount, setAmount] = useState(1);
  const [rate, setRate] = useState<number>(11);
  const [wait, setWait] = useState<number>(18);
  const [extra, setExtra] = useState(2_000);
  const [income, setIncome] = useState<keyof typeof SCHEMES | ''>('');

  const range = AMOUNTS[amount];
  const owed = (a: number) => a * (1 + (rate * wait) / 1200); // simple interest until EMIs start
  const emi = (a: number) => monthlyPayment(owed(a), rate, YEARS);
  const base = payOff(owed(range.mid), rate, emi(range.mid))!;
  const faster = payOff(owed(range.mid), rate, emi(range.mid) + extra)!;
  // Paying the interest as it builds leaves only the borrowed amount for the EMIs.
  const studyInterest = (range.mid * rate) / 1200;
  const paidOnTime = payOff(range.mid, rate, monthlyPayment(range.mid, rate, YEARS))!;
  const studySaving = base.total - (paidOnTime.total + studyInterest * wait);
  const now = new Date();
  const monthYear = (after: number) => new Date(now.getFullYear(), now.getMonth() + after, 1).toLocaleString('en-IN', { month: 'short', year: 'numeric' });
  const emiText = !range.lo ? `up to ${rupees(emi(range.hi))}` : !range.hi ? `${rupees(emi(range.lo))} or more` : `${rupees(emi(range.lo))} to ${rupees(emi(range.hi))}`;

  // The loan form picks these up after sign-up, so the person only has to correct them and save.
  const carry = () => {
    try { localStorage.setItem(CARRY_KEY, JSON.stringify({ name: 'My education loan', balance: range.mid, rate, payment: '', currency: 'INR' })); } catch {}
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-head text-3xl font-semibold text-[#0f3d32] sm:text-4xl">What will your education loan cost you?</h1>
        <p className="mt-2 text-[#4a5361]">Tap three answers. See your EMI and how to pay less. No sign-up.</p>
      </div>
      <Choices label="How much is the loan?" columns={2} value={amount} onPick={setAmount} options={AMOUNTS.map((a, i) => [a.label, i] as const)} />
      <Choices label="Who is it from?" columns={3} value={rate} onPick={setRate} options={RATES} />
      <Choices label="When does your course end?" columns={2} value={wait} onPick={setWait} options={ENDS} />

      <div role="status" className="rounded-3xl bg-[#0f3d32] p-6 text-white sm:p-8">
        <p className="text-sm text-[#d5e2dc]">Your EMI would be about</p>
        <p className="font-head text-3xl font-semibold text-[#d8f2a7] sm:text-4xl">{emiText}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/15 pt-3 text-sm text-[#d5e2dc]">
          <div><dt>EMIs start</dt><dd className="text-lg font-semibold text-white">{monthYear(wait)}</dd></div>
          <div><dt>Last EMI</dt><dd className="text-lg font-semibold text-white">{monthYear(wait + base.months)}</dd></div>
        </dl>
      </div>

      <h2 className="font-head pt-2 text-2xl font-semibold text-[#0f3d32]">Three ways to pay less</h2>

      <section aria-labelledby="way-study" className="cp-card space-y-2 p-5">
        <h3 id="way-study" className="font-semibold">1. Pay the interest before EMIs start</h3>
        <p className="text-sm text-[#4a5361]">About <strong>{rupees(studyInterest)} a month</strong> stops the loan from growing.</p>
        <p role="status" className="font-head text-2xl font-semibold text-[#0f6b53]">Keeps about {rupees(studySaving)}</p>
      </section>

      <section aria-labelledby="way-extra" className="cp-card space-y-3 p-5">
        <h3 id="way-extra" className="font-semibold">2. Add a little to every EMI</h3>
        <Choices label="Extra each month" columns={3} value={extra} onPick={setExtra} options={EXTRAS.map((x) => [rupees(x), x] as const)} />
        <p role="status" className="font-head text-2xl font-semibold text-[#0f6b53]">Keeps about {rupees(base.total - faster.total)}<span className="block text-sm font-medium text-[#4a5361]">and finishes {base.months - faster.months} months sooner, in {monthYear(wait + faster.months)}.</span></p>
      </section>

      <section aria-labelledby="way-help" className="cp-card space-y-3 p-5">
        <h3 id="way-help" className="font-semibold">3. Check for government help</h3>
        <Choices label="Family income in a year" columns={3} value={income} onPick={setIncome} options={INCOMES} />
        <p role="status" className="text-sm empty:hidden">{income && SCHEMES[income]}</p>
        <p className="text-sm text-[#4a5361]">Interest you pay may also be deductible from taxable income (section 129, earlier 80E), generally only in the old tax regime. Rules change, so confirm on the PM Vidyalaxmi portal and with your bank.</p>
      </section>

      <div className="space-y-2 text-center">
        <Link href="/register" onClick={carry} className="cp-btn-primary w-full">Save this loan</Link>
        <p className="text-sm text-[#55606e]">Free to start. We fill in your answers; you correct them. No card and no bank linking.</p>
      </div>

      <p className="text-xs text-[#55606e]">A rough estimate over {YEARS} years, using the middle of your range, with the whole loan paid out today and simple interest until EMIs start. Real loans are often paid out in parts, which costs less. Not a quote.</p>
    </div>
  );
}
