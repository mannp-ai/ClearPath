'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import { api } from '@/lib/api';

export type BillingStatus = { plan: 'free' | 'pro'; pro: boolean; proUntil: string | null; requested: boolean; paymentsEnabled: boolean };

export const fetchBilling = async () => (await api.get<BillingStatus>('/api/v1/billing/status')).data;
export const requestPro = async () => { await api.post('/api/v1/billing/request-pro'); };

// The server decides who has Pro and enforces it. This only reads the answer so the page can show the right thing.
// `status` is null until it is known (or if it could not be loaded), so nothing is unlocked by default.
export function useBilling() {
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let active = true;
    fetchBilling().then((s) => active && setStatus(s)).catch(() => active && setStatus(null)).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [tries]);
  // error: the plan could not be checked (for example the API is waking up). Pages show a retry instead of an upgrade card.
  return { status, loading, pro: status?.pro ?? false, error: !loading && status === null, retry: () => { setLoading(true); setTries((n) => n + 1); }, setStatus };
}

export const isProRequired = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 402;

export const PRO_FEATURES = [
  { title: 'Saved plans and history', detail: 'Keep every plan you make and come back to it later.' },
  { title: 'Side-by-side comparison', detail: 'Put two to four saved plans next to each other.' },
  { title: 'Deadline and recertification reminders', detail: 'Reminders for the dates you must not miss, such as your yearly income recertification.' },
  { title: 'Federal rule-change alerts', detail: 'A notice, with its official source, when a published federal rule changes.' },
  { title: 'Personalised PDF reports', detail: 'A report built from your own loans and plans to keep or take to your servicer.' },
];
