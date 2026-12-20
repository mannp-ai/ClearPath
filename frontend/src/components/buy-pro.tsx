'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { track } from '@/lib/track';
import { api, getApiErrorMessage } from '@/lib/api';
import { usePreferences } from '@/lib/preferences';

type Checkout = { keyId: string; orderId: string; amount: number; currency: string };
declare global { interface Window { Razorpay?: new (options: object) => { open: () => void } } }

const loadCheckout = () => new Promise<void>((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.onload = () => resolve();
  script.onerror = () => { script.remove(); reject(new Error('The payment window could not load. Check your connection and try again.')); };
  document.body.appendChild(script);
});

// The server sets the price and decides whether the payment counts; this only opens Razorpay's window.
export function BuyPro({ period }: { period: 'monthly' | 'yearly' }) {
  const { user, ready } = usePreferences();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const buy = async () => {
    setBusy(true); setMessage('');
    try {
      const [{ data }] = await Promise.all([api.post<Checkout>('/api/v1/billing/checkout', { period }), loadCheckout()]);
      new window.Razorpay!({
        key: data.keyId, order_id: data.orderId, amount: data.amount, currency: data.currency,
        name: 'ClearPath', description: period === 'yearly' ? 'Pro for one year' : 'Pro for 30 days',
        theme: { color: '#0f3d32' },
        handler: async (payment: object) => {
          try {
            await api.post('/api/v1/billing/verify', payment);
            track('purchase', { currency: data.currency, value: data.amount / 100 });
            setMessage('Payment received. Pro is now on for your account.');
          } catch (e) { setMessage(getApiErrorMessage(e)); }
        },
      }).open();
    } catch (e) {
      setMessage(getApiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  // Applies a payment that finished while the page was closed, and shows what the student already has.
  const [until, setUntil] = useState('');
  useEffect(() => {
    if (!user) return;
    api.get<{ plan: string; proUntil: string | null }>('/api/v1/billing/status')
      .then(({ data }) => { if (data.plan === 'pro' && data.proUntil && new Date(data.proUntil) > new Date()) setUntil(new Date(data.proUntil).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })); })
      .catch(() => {});
  }, [user, message]);

  const style = `${period === 'yearly' ? 'cp-btn-lime' : 'cp-btn-secondary'} mt-6 w-full justify-center text-center`;
  if (!ready) return null;
  if (!user) return <Link href="/register?redirect=/pricing" className={style}>Sign up to buy</Link>;
  return (
    <>
      <button type="button" className={style} disabled={busy} onClick={buy}>{period === 'yearly' ? 'Get a year' : 'Get 30 days'}</button>
      <p role="status" className="mt-2 text-sm empty:hidden">{message}</p>
      {until && <p className="mt-2 text-sm">You have Pro until {until}. Buying adds more days.</p>}
    </>
  );
}
