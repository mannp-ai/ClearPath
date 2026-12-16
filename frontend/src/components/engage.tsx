'use client';

// Small "try it" pieces for the public pages: pick your situation, guess then see, myth or fact.
// No scores saved, no fake urgency: debt is not a game here.
import Link from 'next/link';
import { useState } from 'react';
import { STAGES } from '@/lib/learn';
import { monthlyPayment, payOff } from '@/lib/learnMath';

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const pill = (on: boolean) => (on ? 'cp-btn-primary' : 'cp-btn-secondary');

const STEPS: [string, string[]][] = [
  ['Choosing a college', ['Compare net price, not tuition', 'File the free FAFSA', 'Add up all the years before you borrow']],
  ['Studying now', ['Check which of your loans build interest today', 'Make a simple monthly budget', 'Borrow only what this term needs']],
  ['About to graduate', ['Find your loan servicer', 'Write down every balance, rate and due date', 'Note when your grace period ends']],
  ['Repaying', ['Pay every minimum on time', 'Decide where any extra money goes', 'Call your servicer early if money is tight']],
  ['Building ahead', ['Grow an emergency fund', 'Check your free credit reports', 'Learn how compounding works before investing']],
];

export function StagePicker() {
  const [stage, setStage] = useState(-1);
  return (
    <section aria-labelledby="where" className="cp-card p-6 sm:p-8">
      <h2 id="where" className="font-head text-2xl font-semibold">Where are you right now?</h2>
      <p className="mt-1 text-sm text-[#4a5361]">Pick one. You get three things worth doing next.</p>
      <div className="mt-4 flex flex-wrap gap-2">{STEPS.map(([label], i) => <button key={label} type="button" aria-pressed={stage === i} className={pill(stage === i)} onClick={() => setStage(i)}>{label}</button>)}</div>
      <div aria-live="polite">
        {stage >= 0 && (
          <div className="mt-5 rounded-xl bg-[#eef8dc] p-5">
            <ol className="space-y-2">{STEPS[stage][1].map((step, i) => <li key={step} className="flex gap-3"><span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0f3d32] text-xs font-semibold text-[#d8f2a7]">{i + 1}</span>{step}</li>)}</ol>
            <Link href={`/learn/roadmap#stage-${stage + 1}`} className="cp-btn-primary mt-4 inline-flex">Open the {STAGES[stage].title.toLowerCase()} stage</Link>
          </div>
        )}
      </div>
    </section>
  );
}

const BORROWED = 30000;
const RATE = 6;
const total = (years: number) => { const pay = monthlyPayment(BORROWED, RATE, years); return { pay, total: payOff(BORROWED, RATE, pay)!.total }; };

export function GuessCost() {
  const [guess, setGuess] = useState<number | null>(null);
  const ten = total(10), twenty = total(20);
  return (
    <section aria-labelledby="guess" className="rounded-2xl bg-[#0f3d32] p-6 text-white sm:p-8">
      <p className="text-sm font-semibold text-[#d8f2a7]">Quick guess</p>
      <h2 id="guess" className="font-head mt-1 text-2xl font-semibold">You borrow {money(BORROWED)} at {RATE}% and repay over 10 years. What do you pay back in total?</h2>
      <div className="mt-4 flex flex-wrap gap-2">{[30000, 34000, 40000].map((n) => <button key={n} type="button" aria-pressed={guess === n} onClick={() => setGuess(n)} className={`min-h-11 rounded-lg border px-4 font-semibold ${guess === n ? 'border-[#d8f2a7] bg-[#d8f2a7] text-[#0a2e25]' : 'border-white/40 hover:bg-white/10'}`}>About {money(n)}</button>)}</div>
      <div aria-live="polite">
        {guess !== null && (
          <div className="mt-5 space-y-2">
            <p className="font-head text-xl">{guess === 40000 ? 'Yes.' : 'Higher than that.'} About <strong className="text-[#d8f2a7]">{money(ten.total)}</strong>, at {money(ten.pay)} a month.</p>
            <p>Stretch it to 20 years and the payment drops to {money(twenty.pay)}, but the total rises to {money(twenty.total)}.</p>
            <p className="text-sm text-white/80">An illustration with a fixed rate and no fees, not a quote.</p>
          </div>
        )}
      </div>
    </section>
  );
}

const CLAIMS: [string, boolean, string][] = [
  ['No payment is due while I study, so no interest builds.', false, 'Unsubsidized loans build interest from the day the money is paid out.'],
  ['Checking my own credit report lowers my score.', false, 'Looking at your own report has no effect on your score.'],
  ['Refinancing federal loans with a private lender gives up federal protections.', true, 'The new loan is private, and the change cannot be undone.'],
  ['You have to pay to file the FAFSA.', false, 'The FAFSA is free.'],
];

export function MythOrFact() {
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  return (
    <section aria-labelledby="myth">
      <h2 id="myth" className="font-head text-2xl font-semibold">Myth or fact?</h2>
      <p role="status" className="mt-1 text-sm text-[#4a5361]">{Object.keys(answers).length} of {CLAIMS.length} checked</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {CLAIMS.map(([claim, truth, why], i) => (
          <li key={claim} className="cp-card flex flex-col p-5">
            <p className="font-semibold">{claim}</p>
            <div className="mt-auto flex gap-2 pt-4">{[false, true].map((choice) => <button key={String(choice)} type="button" aria-pressed={answers[i] === choice} aria-label={`${choice ? 'Fact' : 'Myth'}: ${claim}`} className={pill(answers[i] === choice)} onClick={() => setAnswers({ ...answers, [i]: choice })}>{choice ? 'Fact' : 'Myth'}</button>)}</div>
            <p aria-live="polite" className="text-sm">{i in answers && <span className="mt-3 block rounded-lg bg-[#eef8dc] p-3"><strong>{answers[i] === truth ? 'Right.' : 'Not quite.'}</strong> It is a {truth ? 'fact' : 'myth'}. {why}</span>}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
