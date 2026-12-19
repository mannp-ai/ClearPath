'use client';

import { useSyncExternalStore } from 'react';
import type { RepaymentComparison, RepaymentSummary } from '@/lib/api';

// Plan choices remembered for display: the first payment month and the extra amount.
// shortcut: kept in this browser; store them on the profile when people need them on a second device.
const EVENT = 'clearpath-first-payment';
const subscribe = (notify: () => void) => { window.addEventListener(EVENT, notify); window.addEventListener('storage', notify); return () => { window.removeEventListener(EVENT, notify); window.removeEventListener('storage', notify); }; };
export const readStored = (name: string, userId?: string | null) => { try { return localStorage.getItem(`${name}:${userId ?? ''}`) ?? ''; } catch { return ''; } };

export function useStored(name: string, userId?: string | null): [string, (value: string) => void] {
  const value = useSyncExternalStore(subscribe, () => readStored(name, userId), () => '');
  return [value, (next) => {
    try { localStorage.setItem(`${name}:${userId ?? ''}`, next); } catch {}
    window.dispatchEvent(new Event(EVENT));
  }];
}

export const useFirstPayment = (userId?: string | null) => useStored(EVENT, userId);

// The extra monthly amount someone picked on My plan; 100 (scaled to the loan's currency) is only the example until they do.
export const EXTRA_KEY = 'clearpath-extra';
export const extraFrom = (stored: string, scale = 1) => (stored !== '' && Number(stored) >= 0 ? Number(stored) : 100 * scale);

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
