'use client';

import { useState, type CSSProperties } from 'react';

// Every figure here is ClearPath's engine output for three made-up sample loans (₹14,00,000 total, ₹18,970 a month
// minimum, ten years each), calculated for a January 2027 start. Balances are every six months. Recompute if the engine changes.
const LOANS = [
  ['Public bank loan', '₹7,50,000', '9.5%'],
  ['NBFC loan', '₹4,00,000', '12.5%'],
  ['Private bank loan', '₹2,50,000', '10.75%'],
];

const TOTAL = 1400000;

const MINIMUMS = { months: 120, date: 'Dec 2036', interest: 876024, balances: [1400000, 1359364, 1316548, 1271436, 1223900, 1173810, 1121025, 1065399, 1006776, 944992, 879875, 811241, 738897, 662641, 582257, 497518, 408184, 314002, 214706, 110012, 0] };

const OPTIONS = [
  { extra: 0, months: 120, date: 'Dec 2036', interest: 876024, balances: MINIMUMS.balances },
  { extra: 1000, months: 109, date: 'Jan 2036', interest: 775636, balances: [1400000, 1353205, 1303836, 1251750, 1196793, 1138805, 1077616, 1013047, 944907, 872996, 797102, 717000, 632452, 543209, 449005, 349559, 244713, 134432, 18728, 0] },
  { extra: 2000, months: 101, date: 'May 2035', interest: 699824, balances: [1400000, 1347047, 1291125, 1232064, 1169686, 1103801, 1034208, 960695, 883039, 801001, 714329, 622759, 526007, 423898, 316429, 203441, 84961, 0] },
  { extra: 3000, months: 93, date: 'Oct 2034', interest: 639449, balances: [1400000, 1340888, 1278413, 1212378, 1142579, 1068796, 990799, 908344, 821170, 729005, 631556, 528630, 420265, 306241, 186622, 61207, 0] },
  { extra: 5000, months: 82, date: 'Oct 2033', interest: 547912, balances: [1400000, 1328571, 1252989, 1173006, 1088364, 998787, 903982, 803641, 697438, 585389, 467400, 343355, 213294, 76931, 0] },
  { extra: 10000, months: 63, date: 'Mar 2032', interest: 407680, balances: [1400000, 1297779, 1189429, 1074577, 952829, 823764, 687380, 543689, 392734, 234466, 68529, 0] },
];

const W = 480;
const H = 150;
const POINTS = MINIMUMS.balances.length;
// Months from December 2026 to January of each labelled year.
const YEARS = [['2028', 13], ['2030', 37], ['2032', 61], ['2034', 85], ['2036', 109]] as const;

// Every curve has the same number of points (spare ones rest on the payoff point) so one can morph into another.
const line = (plan: { months: number; balances: number[] }) =>
  Array.from({ length: POINTS }, (_, i) => {
    const last = plan.balances.length - 1;
    const month = i >= last ? plan.months : i * 6;
    const balance = i >= last ? 0 : plan.balances[i];
    return `${i ? 'L' : 'M'}${((month / MINIMUMS.months) * W).toFixed(1)},${(H - (balance / TOTAL) * (H - 4) - 2).toFixed(1)}`;
  }).join(' ');

const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`;

export function PayoffDemo() {
  const [extra, setExtra] = useState(2000);
  const plan = OPTIONS.find((option) => option.extra === extra) ?? OPTIONS[0];
  const path = line(plan);

  return (
    <div id="example" className="cp-rise cp-rise-late scroll-mt-20 rounded-2xl bg-white p-5 text-[#0b0f1a] shadow-[0_32px_80px_-32px_rgba(0,0,0,0.6)] sm:p-7">
      <h2 className="text-lg font-semibold">Try it with sample education loans</h2>
      <details className="mt-1 text-sm">
        <summary className="min-h-8 cursor-pointer py-1 text-[#55606e]">3 loans, ₹14,00,000 owed, ₹18,970 a month EMI</summary>
        <ul className="mt-1">
          {LOANS.map(([name, balance, rate]) => (
            <li key={name} className="flex justify-between gap-2 border-b border-[#eef0ec] py-1">
              <span className="text-[#55606e]">{name}</span>
              <span className="tabular-nums">{balance} at {rate}</span>
            </li>
          ))}
        </ul>
      </details>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">Pay this much extra each month</legend>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {OPTIONS.map((option) => (
            <label key={option.extra} className="cursor-pointer">
              <input type="radio" name="extra" value={option.extra} checked={extra === option.extra} onChange={() => setExtra(option.extra)} className="peer sr-only" />
              <span className="flex min-h-11 items-center justify-center rounded-lg border border-[#cfd4dc] text-sm font-semibold tabular-nums transition-colors peer-checked:border-[#0f3d32] peer-checked:bg-[#0f3d32] peer-checked:text-[#d8f2a7] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#0f3d32]">
                {rupees(option.extra)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite" className="mt-5">
        <p className="text-sm text-[#55606e]">You are debt-free by</p>
        <p className="font-editorial text-5xl leading-tight tabular-nums text-[#0f3d32] sm:text-6xl">{plan.date}</p>
        <p className="mt-1 text-sm">
          {plan.extra === 0 ? (
            <>This is what minimum EMIs alone cost: {rupees(plan.interest)} in interest.</>
          ) : (
            <><strong>{MINIMUMS.months - plan.months} months sooner</strong> than minimum EMIs, with {rupees(plan.interest)} interest ({rupees(MINIMUMS.interest - plan.interest)} less).</>
          )}
        </p>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Balance falls to zero by ${plan.date} with ${rupees(extra)} extra, compared with ${MINIMUMS.date} on minimum payments.`} className="cp-draw mt-4 w-full">
        <line x1="0" x2={W} y1={H - 2} y2={H - 2} stroke="#e5e8ee" />
        <path d={line(MINIMUMS)} fill="none" stroke="#9aa3af" strokeWidth="2" strokeDasharray="5 4" />
        {/* `d` as a style lets the curve glide between amounts; the attribute covers browsers without it. */}
        <path d={path} style={{ d: `path("${path}")`, transition: 'd 450ms cubic-bezier(0.22, 1, 0.36, 1)' } as CSSProperties} fill="none" stroke="#0f3d32" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div aria-hidden="true" className="relative h-5 text-xs tabular-nums text-[#55606e]">
        {YEARS.map(([year, month]) => (
          <span key={year} className="absolute -translate-x-1/2" style={{ left: `${(month / MINIMUMS.months) * 100}%` }}>{year}</span>
        ))}
      </div>
      <p className="mt-2 text-xs text-[#55606e]">Solid: Avalanche (extra to the highest rate first). Dashed: minimums only. Estimates for made-up loans.</p>
    </div>
  );
}
