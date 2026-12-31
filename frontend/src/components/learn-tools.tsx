'use client';

import { useState, type ReactNode } from 'react';
import { PayoffDemo } from '@/components/payoff-demo';
import { TOOL_NAMES } from '@/lib/learn';
import { monthlyPayment, payOff } from '@/lib/learnMath';

const money = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function useNumbers<T extends Record<string, number>>(start: T) {
  const [values, setValues] = useState(start);
  const field = (key: keyof T & string, label: string, max = 100_000_000) => (
    <label className="block text-sm font-medium" key={key}>{label}
      <input type="number" inputMode="decimal" min={0} max={max} className="cp-input mt-1 w-full" value={values[key]} onChange={(e) => setValues({ ...values, [key]: Math.min(max, Math.max(0, Number(e.target.value))) })} />
    </label>
  );
  return [values, field] as const;
}

const Result = ({ children }: { children: ReactNode }) => <p role="status" className="rounded-lg bg-[#eef8dc] p-3 text-sm">{children}</p>;
const Grid = ({ children }: { children: ReactNode }) => <div className="grid gap-3 sm:grid-cols-3">{children}</div>;

function Interest() {
  const [v, field] = useNumbers({ balance: 500000, rate: 10, payment: 6608 });
  const r = payOff(v.balance, v.rate, v.payment);
  const month = v.balance * v.rate / 1200;
  return (<>
    <Grid>{field('balance', 'Amount owed (₹)')}{field('rate', 'Interest rate (% a year)', 40)}{field('payment', 'Payment each month (₹)')}</Grid>
    <Result>Interest in the first month is about {money(month)}. {r ? `Paying ${money(v.payment)} a month clears it in ${r.months} months, with ${money(r.interest)} interest (${money(r.total)} in total).` : 'That payment does not cover the interest, so the debt would never be paid off.'}</Result>
  </>);
}

function Borrowing() {
  const [v, field] = useNumbers({ amount: 1000000, rate: 10, years: 10 });
  const rows = [v.amount, v.amount * 1.5].map((amount) => {
    const pay = monthlyPayment(amount, v.rate, Math.max(1, v.years));
    return { amount, pay, total: payOff(amount, v.rate, pay)?.total ?? 0 };
  });
  return (<>
    <Grid>{field('amount', 'Amount borrowed (₹)')}{field('rate', 'Interest rate (% a year)', 40)}{field('years', 'Years to repay', 30)}</Grid>
    <Result>{rows.map((r) => `Borrow ${money(r.amount)}: about ${money(r.pay)} a month, ${money(r.total)} in total.`).join(' ')}</Result>
  </>);
}

function Budget() {
  const [v, field] = useNumbers({ income: 30000, rent: 10000, food: 6000, transport: 2500, other: 4000, savings: 3000 });
  const left = v.income - v.rent - v.food - v.transport - v.other - v.savings;
  return (<>
    <Grid>{field('income', 'Money in each month (₹)')}{field('rent', 'Housing (₹)')}{field('food', 'Food (₹)')}{field('transport', 'Transport (₹)')}{field('other', 'Everything else (₹)')}{field('savings', 'Savings (₹)')}</Grid>
    <Result>{left >= 0 ? `You have ${money(left)} left over each month.` : `You are ${money(-left)} short each month. Look at flexible costs first.`}</Result>
  </>);
}

const ITEMS: [string, string][] = [['Rent', 'need'], ['Concert tickets', 'want'], ['Required textbook', 'need'], ['Newest phone', 'want'], ['Basic groceries', 'need'], ['Food delivery', 'want']];
function NeedsWants() {
  const [picked, setPicked] = useState<Record<string, string>>({});
  return (
    <ul className="space-y-3">
      {ITEMS.map(([item, answer]) => (
        <li key={item} className="flex flex-wrap items-center gap-2 text-sm">
          <span className="w-40 font-medium">{item}</span>
          {['need', 'want'].map((choice) => <button key={choice} type="button" aria-pressed={picked[item] === choice} aria-label={`${item} is a ${choice}`} className={picked[item] === choice ? 'cp-btn-primary' : 'cp-btn-secondary'} onClick={() => setPicked({ ...picked, [item]: choice })}>{choice === 'need' ? 'Need' : 'Want'}</button>)}
          {picked[item] && <span role="status">{picked[item] === answer ? 'Most people would agree.' : `Usually a ${answer}, though your situation may differ.`}</span>}
        </li>
      ))}
    </ul>
  );
}

function CreditCard() {
  const [v, field] = useNumbers({ balance: 20000, rate: 42, payment: 1500 });
  const r = payOff(v.balance, v.rate, v.payment);
  return (<>
    <Grid>{field('balance', 'Card balance (₹)')}{field('rate', 'Interest rate (% a year)', 60)}{field('payment', 'Payment each month (₹)')}</Grid>
    <Result>{r ? `About ${r.months} months to clear, with ${money(r.interest)} in interest.` : 'That payment does not cover the interest, so the balance would keep growing.'}</Result>
  </>);
}

function EmergencyFund() {
  const [v, field] = useNumbers({ costs: 20000, months: 3, saving: 3000 });
  const goal = v.costs * v.months;
  return (<>
    <Grid>{field('costs', 'Essential costs a month (₹)')}{field('months', 'Months to cover', 24)}{field('saving', 'You can save each month (₹)')}</Grid>
    <Result>Your goal is {money(goal)}. {v.saving > 0 ? `Saving ${money(v.saving)} a month gets you there in ${Math.ceil(goal / v.saving)} months.` : 'Add a monthly saving to see how long it takes.'}</Result>
  </>);
}

const TOOLS: Record<string, [() => ReactNode, string]> = {
  interest: [Interest, 'Assumes a fixed rate, interest charged monthly and no fees. Real loans build interest daily.'],
  borrowing: [Borrowing, 'Assumes a fixed rate, level payments from the start and no fees. It ignores interest built while studying.'],
  budget: [Budget, 'A sketch of one month. Nothing you type is saved or sent.'],
  'needs-wants': [NeedsWants, 'There are no perfect answers. Nothing is saved or scored.'],
  'credit-card': [CreditCard, 'Assumes no new spending, a fixed rate charged monthly and no fees. Card issuers calculate daily.'],
  'emergency-fund': [EmergencyFund, 'Ignores any interest your savings earn.'],
  strategy: [PayoffDemo, 'Made-up sample loans, calculated by ClearPath’s repayment engine. The planner does this with your own loans.'],
};

export function LearnTool({ id }: { id: string }) {
  const tool = TOOLS[id];
  if (!tool) return null;
  const [Tool, limits] = tool;
  return (
    <section aria-label={TOOL_NAMES[id]} className="cp-card space-y-4 p-5">
      <h2 className="font-head text-xl font-semibold">{TOOL_NAMES[id]}</h2>
      <Tool />
      <p className="text-xs text-[#55606e]">{limits} For learning only, not a quote or advice.</p>
    </section>
  );
}
