'use client';

import { useSyncExternalStore } from 'react';
import type { RepaymentComparison, RepaymentSummary } from '@/lib/api';

// When payments start, as 'YYYY-MM'. Display only: it moves the dates, never the amounts.
// shortcut: kept in this browser; store it on the profile when people need it on a second device.
const EVENT = 'clearpath-first-payment';
const subscribe = (notify: () => void) => { window.addEventListener(EVENT, notify); window.addEventListener('storage', notify); return () => { window.removeEventListener(EVENT, notify); window.removeEventListener('storage', notify); }; };
const read = (key: string) => { try { return localStorage.getItem(key) ?? ''; } catch { return ''; } };

export function useFirstPayment(userId?: string | null): [string, (value: string) => void] {
  const key = `${EVENT}:${userId ?? ''}`;
  const value = useSyncExternalStore(subscribe, () => read(key), () => '');
  return [value, (next) => {
    try { localStorage.setItem(key, next); } catch {}
    window.dispatchEvent(new Event(EVENT));
  }];
}

// Months between "next month" (what the calculation assumes) and the chosen first payment. Never negative.
export function monthsLater(first: string, today = new Date()): number {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(first);
  if (!match) return 0;
  return Math.max(0, (Number(match[1]) - today.getFullYear()) * 12 + Number(match[2]) - 1 - today.getMonth() - 1);
}

export function fromFirstPayment(plan: RepaymentComparison, first: string, today = new Date()): RepaymentComparison {
  const later = monthsLater(first, today);
  if (!later) return plan;
  const label = (index: number) => new Date(today.getFullYear(), today.getMonth() + index + later, 1).toLocaleString('en-US', { month: 'short', year: 'numeric' });
  const move = (s: RepaymentSummary): RepaymentSummary => ({
    ...s,
    estimated_debt_free_date: s.payoff_months ? label(s.payoff_months) : s.estimated_debt_free_date,
    schedule: s.schedule?.map((m) => ({ ...m, year_month: label(m.month_index) })),
  });
  return { ...plan, baseline: move(plan.baseline), avalanche: move(plan.avalanche), snowball: move(plan.snowball) };
}
