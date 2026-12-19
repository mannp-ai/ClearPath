import crypto from 'crypto';

// One-time passes, not auto-renewal: the student pays, gets Pro for that many days, and is never charged again.
// Amounts are in paise. Change a price here and on the pricing page together.
export const PRICES = {
  monthly: { amount: 10000, days: 30 },
  yearly: { amount: 79900, days: 365 },
} as const;
export type Period = keyof typeof PRICES;

// Selling is on only when switched on AND both keys exist, so adding a key alone locks nothing.
export const paymentsEnabled = () => process.env.PAYMENTS_ENABLED === 'true' && !!process.env.RAZORPAY_KEY_ID && !!process.env.RAZORPAY_KEY_SECRET;

export type Order = { id: string; amount: number; currency: string; status: string; notes?: { userId?: string; period?: string } };

async function call(path: string, body?: unknown): Promise<Order> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch(`https://api.razorpay.com/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Razorpay answered ${res.status}`);
  return (await res.json()) as Order;
}

export const createOrder = (userId: string, period: Period) =>
  call('orders', { amount: PRICES[period].amount, currency: 'INR', receipt: `${period}-${Date.now()}`, notes: { userId, period } });

export const fetchOrder = (orderId: string) => call(`orders/${encodeURIComponent(orderId)}`);

export function validSignature(orderId: string, paymentId: string, signature: string): boolean {
  const expected = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET ?? '').update(`${orderId}|${paymentId}`).digest();
  const given = Buffer.from(signature, 'hex');
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}
