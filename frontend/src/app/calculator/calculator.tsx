'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Calculator as CalcIcon } from 'lucide-react';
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
  const money = (n: number) => formatMoney(n, currency, locale);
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

  return (
    <div className="grid gap-6 md:grid-cols-2 md:items-start">
      <form className="cp-card grid gap-4 border-[#d5ded9] border-t-4 border-t-[#0f3d32] bg-white p-6 shadow-md" onSubmit={(e) => e.preventDefault()} noValidate>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef0ec] pb-3">
          <span className="font-head text-sm font-semibold text-[#0b0f1a]">Loan details</span>
          <button
            type="button"
            onClick={resetToSample}
            className="rounded-full bg-[#eef8dc] px-3 py-1 text-xs font-semibold text-[#0f3d32] transition-colors hover:bg-[#d8f2a7]"
          >
            Reset to sample
          </button>
        </div>
        {/* On phones the full result sits below the form, so the headline figure is repeated here. */}
        {!('error' in out) && started && (
          <p className="rounded-lg bg-[#eef8dc] px-3 py-2 text-sm text-[#0b0f1a] md:hidden">Monthly payment: <strong className="text-lg text-[#0f3d32]">{money(out.monthly)}</strong></p>
        )}
        <div>
          <label htmlFor="calc-amount" className="block text-sm font-semibold text-[#0b0f1a]">Loan amount ({symbol})</label>
          <input id="calc-amount" className="cp-input cp-no-spinner mt-1" type="number" inputMode="decimal" placeholder={isInr ? 'e.g. 500000' : 'e.g. 25000'} min={100} max={1000000} value={amount} onFocus={(e) => e.target.select()} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <label htmlFor="calc-rate" className="block text-sm font-semibold text-[#0b0f1a]">Interest rate (% a year)</label>
          <input id="calc-rate" className="cp-input cp-no-spinner mt-1" type="number" inputMode="decimal" placeholder={isInr ? 'e.g. 9.5' : 'e.g. 6.5'} min={0} max={30} step="0.01" value={rate} onFocus={(e) => e.target.select()} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setRate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="calc-years" className="block text-sm font-semibold text-[#0b0f1a]">Years to repay</label>
          <select id="calc-years" className="mt-1 inline-flex h-11 w-full items-center rounded-lg border border-[#8b95a1] bg-white px-[13px] text-base text-[#0b0f1a] focus:border-[#0f3d32] focus:outline-none" value={years} onChange={(e) => setYears(e.target.value)}>{[5, 10, 15, 20, 25].map((y) => <option key={y}>{y}</option>)}</select>
        </div>
        <div>
          <label htmlFor="calc-moratorium" className="block text-sm font-semibold text-[#0b0f1a]">Months before EMIs start (optional)</label>
          <input id="calc-moratorium" className="cp-input cp-no-spinner mt-1" type="number" inputMode="numeric" placeholder="e.g. 30" min={0} max={96} value={moratorium} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setMoratorium(e.target.value)} />
          <p className="mt-1 text-xs text-[#55606e]">Simple interest is added for these months.</p>
        </div>
        <div>
          <label htmlFor="calc-currency" className="block text-sm font-semibold text-[#0b0f1a]">Currency</label>
          <select id="calc-currency" className="mt-1 inline-flex h-11 w-full items-center rounded-lg border border-[#8b95a1] bg-white px-[13px] text-base text-[#0b0f1a] focus:border-[#0f3d32] focus:outline-none" value={currency} onChange={(e) => setSelectedCurrency(e.target.value)}>{currencyOptions.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>
        </div>
      </form>
      <div aria-live="polite">
        {!started ? (
          <div className="cp-card space-y-4 border-[#e3ddd0] bg-[#f3efe7] p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0f3d32] text-[#d8f2a7]">
              <CalcIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-head text-lg font-semibold text-[#0b0f1a]">Your repayment estimate</h2>
              <p className="mt-1 text-sm text-[#4a5361]">Enter a loan amount and interest rate to see your monthly payment, total interest, and principal-to-interest split.</p>
            </div>
          </div>
        ) : 'error' in out ? (
          <p role="alert" className="cp-card border-[#fecaca] bg-[#fef2f2] p-5 text-sm font-medium text-[#b91c1c]">{out.error}</p>
        ) : (
          <div className="cp-card space-y-5 border-[#cbe39c] bg-[#eef8dc] p-6 shadow-md">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#0f3d32]">{isSample ? 'Sample loan: monthly payment' : 'Estimated monthly payment'}</p>
              <p className="font-head mt-1 text-4xl font-semibold text-[#0f3d32]">{money(out.monthly)}</p>
            </div>
            <div className="space-y-2 rounded-xl bg-white/80 p-4">
              <div className="flex justify-between text-xs font-medium text-[#4a5361]">
                <span>Principal ({principalPct}%)</span>
                <span>Interest ({100 - principalPct}%)</span>
              </div>
              <div className="flex h-3 overflow-hidden rounded-full bg-[#d8f2a7]" role="img" aria-label={`Principal is ${principalPct}% and interest is ${100 - principalPct}% of total repaid`}>
                <div className="bg-[#0f3d32]" style={{ width: `${principalPct}%` }} />
              </div>
              {out.owed > out.amount && <p className="pt-2 text-sm text-[#0b0f1a]">You would owe <strong>{money(out.owed)}</strong> when EMIs start.</p>}
              <dl className="grid grid-cols-3 gap-2 pt-2 text-sm">
                <div><dt className="text-xs text-[#55606e]">Principal</dt><dd className="font-semibold text-[#0b0f1a]">{money(out.amount)}</dd></div>
                <div><dt className="text-xs text-[#55606e]">Interest</dt><dd className="font-semibold text-[#0b0f1a]">{money(out.interest)}</dd></div>
                <div><dt className="text-xs text-[#55606e]">Total repaid</dt><dd className="font-semibold text-[#0f3d32]">{money(out.total)}</dd></div>
              </dl>
            </div>
            {faster && (
              <div className="rounded-xl bg-white/80 p-4">
                <p id="extra-label" className="text-sm font-semibold text-[#0b0f1a]">Pay extra each month</p>
                <div role="group" aria-labelledby="extra-label" className="mt-2 flex flex-wrap gap-2">
                  {[50, 100, 250].map((step) => (
                    <button key={step} type="button" aria-pressed={extraStep === step} className={extraStep === step ? 'cp-btn-primary' : 'cp-btn-secondary bg-white'} onClick={() => setExtraStep(step)}>{formatMoney(step * extraScale(currency), currency, locale, 0)}</button>
                  ))}
                </div>
                <p className="mt-3 text-sm text-[#0b0f1a]">Debt-free <strong>{out.months - faster.months} months sooner</strong>, saving <strong>{money(out.total - faster.total)}</strong> in interest.</p>
                <p className="mt-1 text-xs text-[#55606e]">Assumes your lender takes the extra off the loan with no prepayment charge.</p>
              </div>
            )}
            <Link href="/register" onClick={carry} className="cp-btn-primary inline-flex">Create an account and save this</Link>
            <p className="text-xs text-[#4a5361]">{isSample ? 'These are sample numbers. Type your own above.' : 'Your figures stay in this browser and fill in the Add a loan form after you sign in here.'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
