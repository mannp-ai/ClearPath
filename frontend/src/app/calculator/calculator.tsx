'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CARRY_KEY, estimate } from '@/lib/calculator';
import { currencySymbol, extraScale, formatMoney } from '@/lib/currency';
import { payOff } from '@/lib/learnMath';
import { useCurrencyOptions, usePreferences } from '@/lib/preferences';

export function Calculator() {
  const { currency: prefCurrency, locale, user } = usePreferences();
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);
  // Visitors start in rupees; signed-in people keep their own setting.
  const currency = selectedCurrency ?? (user ? prefCurrency : 'INR');
  const currencyOptions = useCurrencyOptions(currency);
  const symbol = currencySymbol(currency, locale);
  // null means untouched: the page opens on a sample loan so a result shows straight away.
  const [typedAmount, setAmount] = useState<string | null>(null);
  const [typedRate, setRate] = useState<string | null>(null);
  const isInr = currency === 'INR';
  const amount = typedAmount ?? (isInr ? '500000' : '25000');
  const rate = typedRate ?? (isInr ? '9.5' : '6.5');
  const isSample = typedAmount === null && typedRate === null;
  const [years, setYears] = useState('10');
  const [moratorium, setMoratorium] = useState('');
  const [extraStep, setExtraStep] = useState(100);
  const out = estimate(amount, rate, years, currency, moratorium || '0');
  const started = amount !== '' && rate !== '';
  // Rupees are grouped the Indian way (₹5,00,000), and whole amounts read cleaner than paise.
  const moneyLocale = isInr ? 'en-IN' : locale;
  const money = (n: number) => formatMoney(n, currency, moneyLocale, 0);
  const scale = extraScale(currency);
  const slider = isInr ? { min: 50_000, max: 5_000_000, step: 50_000 } : { min: 1_000 * scale, max: 200_000 * scale, step: 1_000 * scale };
  const extra = extraStep * extraScale(currency);
  const faster = 'error' in out ? null : payOff(out.owed, out.rate, out.monthly + extra);
  const carry = () => {
    if (isSample || 'error' in out) return;
    try { localStorage.setItem(CARRY_KEY, JSON.stringify({ balance: out.owed, rate: out.rate, payment: out.monthly, currency })); } catch {}
  };
  const resetToSample = () => {
    setAmount(null);
    setRate(null);
    setYears('10');
  };
  const principalPct = !('error' in out) && out.total > 0 ? Math.round((out.amount / out.total) * 100) : 0;

  const box = 'cp-input cp-no-spinner w-36 text-right font-semibold tabular-nums';
  const range = 'h-6 w-full cursor-pointer accent-[#0f3d32]';

  return (
    <div className="overflow-hidden rounded-3xl border border-[#e3ddd0] bg-white shadow-[0_30px_60px_-30px_rgba(15,61,50,0.35)] md:grid md:grid-cols-[1.05fr_1fr]">
      <form className="space-y-7 p-6 sm:p-9" onSubmit={(e) => e.preventDefault()} noValidate>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-head text-xl font-semibold text-[#0b0f1a]">Your loan</h2>
          <button type="button" onClick={resetToSample} className="inline-flex min-h-11 items-center text-sm font-medium text-[#0f3d32] underline-offset-4 hover:underline">Reset</button>
        </div>
        {/* On phones the result sits below the form, so the headline figure is repeated here. */}
        {!('error' in out) && <p className="rounded-2xl bg-[#0f3d32] px-4 py-3 text-sm text-[#d5e2dc] md:hidden">Monthly payment <strong className="font-head block text-3xl text-[#d8f2a7]">{money(out.monthly)}</strong></p>}
        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="calc-amount" className="text-sm font-medium text-[#4a5361]">Loan amount ({symbol})</label>
            <input id="calc-amount" className={box} type="number" inputMode="decimal" value={amount} onFocus={(e) => e.target.select()} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <input type="range" aria-label="Loan amount slider" aria-valuetext={money(Number(amount))} className={range} {...slider} value={Number(amount) || 0} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="calc-rate" className="text-sm font-medium text-[#4a5361]">Interest rate (% a year)</label>
            <input id="calc-rate" className={box} type="number" inputMode="decimal" min={0} max={30} step="0.01" value={rate} onFocus={(e) => e.target.select()} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setRate(e.target.value)} />
          </div>
          <input type="range" aria-label="Interest rate slider" aria-valuetext={`${rate}%`} className={range} min={0} max={20} step={0.25} value={Number(rate) || 0} onChange={(e) => setRate(e.target.value)} />
        </div>
        <div>
          <p id="years-label" className="text-sm font-medium text-[#4a5361]">Years to repay</p>
          <div role="group" aria-labelledby="years-label" className="mt-2 grid grid-cols-5 gap-1 rounded-full bg-[#f3efe7] p-1">
            {['5', '10', '15', '20', '25'].map((y) => (
              <button key={y} type="button" aria-pressed={years === y} onClick={() => setYears(y)} className={`h-11 rounded-full text-sm font-semibold ${years === y ? 'bg-[#0f3d32] text-white' : 'text-[#0b0f1a] hover:bg-white'}`}>{y}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 border-t border-[#eef0ec] pt-6 sm:grid-cols-[2fr_3fr]">
          <div>
            <label htmlFor="calc-moratorium" className="block text-sm font-medium text-[#4a5361]">Months before EMIs start</label>
            <input id="calc-moratorium" className="cp-input cp-no-spinner mt-1" type="number" inputMode="numeric" placeholder="Optional, e.g. 30" min={0} max={96} value={moratorium} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setMoratorium(e.target.value)} />
          </div>
          <div>
            <label htmlFor="calc-currency" className="block text-sm font-medium text-[#4a5361]">Currency</label>
            <select id="calc-currency" className="cp-input mt-1" value={currency} onChange={(e) => setSelectedCurrency(e.target.value)}>{currencyOptions.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>
          </div>
        </div>
      </form>
      <div aria-live="polite" className="bg-[#0f3d32] p-6 text-white sm:p-9">
        {'error' in out ? (
          <p role="alert" className="text-base font-medium text-[#d8f2a7]">{started ? out.error : 'Enter a loan amount and interest rate to see your monthly payment.'}</p>
        ) : (
          <div className="space-y-7">
            <div>
              <p className="text-sm text-[#b9cfc5]">{isSample ? 'Monthly payment on a sample loan' : 'Your monthly payment'}</p>
              <p className="font-head mt-1 text-5xl font-semibold tabular-nums text-[#d8f2a7] sm:text-6xl">{money(out.monthly)}</p>
              {out.owed > out.amount && <p className="mt-2 text-sm text-[#d5e2dc]">You would owe <strong>{money(out.owed)}</strong> when EMIs start.</p>}
            </div>
            <div className="flex items-center gap-6">
              <div role="img" aria-label={`Principal is ${principalPct}% and interest is ${100 - principalPct}% of total repaid`} className="grid h-28 w-28 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#d8f2a7 ${principalPct}%, #5f8f7b 0)` }}>
                <div className="grid h-20 w-20 place-items-center rounded-full bg-[#0f3d32] text-center text-xs text-[#b9cfc5]">{principalPct}%<br />principal</div>
              </div>
              <dl className="flex-1 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between gap-3"><dt className="flex items-center gap-2 text-[#d5e2dc]"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#d8f2a7]" />Principal</dt><dd className="font-semibold">{money(out.amount)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="flex items-center gap-2 text-[#d5e2dc]"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-[#5f8f7b]" />Interest</dt><dd className="font-semibold">{money(out.interest)}</dd></div>
                <div className="flex justify-between gap-3 border-t border-white/15 pt-2"><dt className="text-[#d5e2dc]">Total repaid</dt><dd className="font-semibold">{money(out.total)}</dd></div>
              </dl>
            </div>
            {faster && (
              <div className="rounded-2xl bg-white/[0.07] p-4">
                <p id="extra-label" className="text-sm text-[#d5e2dc]">Pay extra each month</p>
                <div role="group" aria-labelledby="extra-label" className="mt-2 grid grid-cols-3 gap-2">
                  {[50, 100, 250].map((step) => (
                    <button key={step} type="button" aria-pressed={extraStep === step} onClick={() => setExtraStep(step)} className={`h-11 rounded-full border text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#d8f2a7] ${extraStep === step ? 'border-[#d8f2a7] bg-[#d8f2a7] text-[#0f3d32]' : 'border-white/25 text-white hover:bg-white/10'}`}>{formatMoney(step * scale, currency, moneyLocale, 0)}</button>
                  ))}
                </div>
                <p className="mt-3"><strong className="text-[#d8f2a7]">{out.months - faster.months} months sooner</strong>, saving <strong className="text-[#d8f2a7]">{money(out.total - faster.total)}</strong>.</p>
                <p className="mt-1 text-xs text-[#b9cfc5]">If your lender takes the extra off the loan with no prepayment charge.</p>
              </div>
            )}
            <div>
              <Link href="/register" onClick={carry} className="cp-btn-lime w-full">Create an account and save this</Link>
              <p className="mt-3 text-center text-xs text-[#b9cfc5]">{isSample ? 'Sample numbers. Change them to see yours.' : 'Your figures stay in this browser and fill in the Add a loan form after you sign in here.'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
