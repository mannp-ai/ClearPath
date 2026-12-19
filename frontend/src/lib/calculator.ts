// One-loan estimate for visitors. Arithmetic comes from learnMath, which a test holds to the repayment engine.
import { monthlyPayment, payOff } from './learnMath';
import { extraScale, formatMoney } from './currency';

export const CARRY_KEY = 'clearpath-calc'; // figures a visitor chose to take into a new account

export function estimate(amount: string, rate: string, years: string, currency = 'USD', moratorium = '0') {
  const a = Number(amount), r = Number(rate), y = Number(years), m = Number(moratorium);
  // Sized to the currency, not converted; 10,000,000 is the most a saved loan can hold.
  const min = 100 * extraScale(currency), max = Math.min(1_000_000 * extraScale(currency), 10_000_000);
  const money = (n: number) => formatMoney(n, currency, 'en-US', 0);
  if (amount === '' || !(a >= min && a <= max)) return { error: `Enter a loan amount from ${money(min)} to ${money(max)}.` };
  if (rate === '' || !(r >= 0 && r <= 30)) return { error: 'Enter an interest rate from 0% to 30%.' };
  if (!Number.isInteger(y) || y < 1 || y > 30) return { error: 'Choose a term from 1 to 30 years.' };
  if (!Number.isInteger(m) || m < 0 || m > 96) return { error: 'Enter a moratorium from 0 to 96 months.' };
  // Simple interest while no payments are due, added to the loan when EMIs start. Lenders may differ.
  const owed = Math.round((a + (a * r * m) / 1200) * 100) / 100;
  const monthly = monthlyPayment(owed, r, y);
  const paid = payOff(owed, r, monthly)!;
  return { amount: a, owed, rate: r, years: y, monthly, ...paid, interest: Math.round((paid.total - a) * 100) / 100 };
}
