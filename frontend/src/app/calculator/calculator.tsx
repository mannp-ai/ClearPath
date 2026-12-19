'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CARRY_KEY, estimate } from '@/lib/calculator';
import { currencySymbol, formatMoney } from '@/lib/currency';
import { useCurrencyOptions, usePreferences } from '@/lib/preferences';

export function Calculator() {
  const { currency: prefCurrency, locale } = usePreferences();
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);
  const currency = selectedCurrency ?? prefCurrency;
  const currencyOptions = useCurrencyOptions(currency);
  const symbol = currencySymbol(currency, locale);
  const [amount, setAmount] = useState('');
  const [rate, setRate] = useState('');
  const [years, setYears] = useState('10');
  const out = estimate(amount, rate, years, currency);
  const started = amount !== '' && rate !== '';
  const money = (n: number) => formatMoney(n, currency, locale);
  const carry = () => {
    if ('error' in out) return;
    try { localStorage.setItem(CARRY_KEY, JSON.stringify({ balance: out.amount, rate: out.rate, payment: out.monthly, currency })); } catch {}
  };

  return (
    <div className="grid gap-6 md:grid-cols-2 md:items-start">
      <form className="cp-card grid gap-4 p-5" onSubmit={(e) => e.preventDefault()} noValidate>
        <div>
          <label htmlFor="calc-currency" className="block text-sm font-medium">Currency</label>
          <select id="calc-currency" className="mt-1 inline-flex h-11 w-full items-center rounded-lg border border-[#8b95a1] bg-white px-[13px] text-base text-[#0b0f1a] focus:border-[#0f3d32] focus:outline-none" value={currency} onChange={(e) => setSelectedCurrency(e.target.value)}>{currencyOptions.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>
        </div>
        <div>
          <label htmlFor="calc-amount" className="block text-sm font-medium">Loan amount ({symbol})</label>
          <input id="calc-amount" className="cp-input cp-no-spinner mt-1" type="number" inputMode="decimal" min={100} max={1000000} value={amount} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div>
          <label htmlFor="calc-rate" className="block text-sm font-medium">Interest rate (% a year)</label>
          <input id="calc-rate" className="cp-input cp-no-spinner mt-1" type="number" inputMode="decimal" min={0} max={30} step="0.01" value={rate} onWheel={(e) => e.currentTarget.blur()} onChange={(e) => setRate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="calc-years" className="block text-sm font-medium">Years to repay</label>
          <select id="calc-years" className="mt-1 inline-flex h-11 w-full items-center rounded-lg border border-[#8b95a1] bg-white px-[13px] text-base text-[#0b0f1a] focus:border-[#0f3d32] focus:outline-none" value={years} onChange={(e) => setYears(e.target.value)}>{[5, 10, 15, 20, 25].map((y) => <option key={y}>{y}</option>)}</select>
        </div>
      </form>
      <div aria-live="polite">
        {!started ? <p className="cp-card p-5 text-sm text-[#55606e]">Enter an amount and a rate to see your estimate.</p>
        : 'error' in out ? <p role="alert" className="cp-card p-5 text-sm text-[#b91c1c]">{out.error}</p> : (
          <div className="cp-card space-y-4 bg-[#eef8dc] p-5">
            <p className="text-sm">Estimated monthly payment<span className="font-head block text-4xl font-semibold text-[#0f3d32]">{money(out.monthly)}</span></p>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-[#55606e]">Total repaid</dt><dd className="font-semibold">{money(out.total)}</dd></div>
              <div><dt className="text-[#55606e]">Of which interest</dt><dd className="font-semibold">{money(out.interest)}</dd></div>
            </dl>
            <Link href="/register" onClick={carry} className="cp-btn-primary inline-flex">Create an account and save this</Link>
            <p className="text-xs text-[#55606e]">Your figures stay in this browser and fill in the Add a loan form after you sign in here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
