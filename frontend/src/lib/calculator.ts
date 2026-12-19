// One-loan estimate for visitors. Arithmetic comes from learnMath, which a test holds to the repayment engine.
import { monthlyPayment, payOff } from './learnMath';
import { extraScale, formatMoney } from './currency';

export const CARRY_KEY = 'clearpath-calc'; // figures a visitor chose to take into a new account

export function estimate(amount: string, rate: string, years: string, currency = 'USD') {
  const a = Number(amount), r = Number(rate), y = Number(years);
  // Sized to the currency, not converted; 10,000,000 is the most a saved loan can hold.
  const min = 100 * extraScale(currency), max = Math.min(1_000_000 * extraScale(currency), 10_000_000);
  const money = (n: number) => formatMoney(n, currency, 'en-US', 0);
  if (amount === '' || !(a >= min && a <= max)) return { error: `Enter a loan amount from ${money(min)} to ${money(max)}.` };
  if (rate === '' || !(r >= 0 && r <= 30)) return { error: 'Enter an interest rate from 0% to 30%.' };
  if (!Number.isInteger(y) || y < 1 || y > 30) return { error: 'Choose a term from 1 to 30 years.' };
  const monthly = monthlyPayment(a, r, y);
  return { amount: a, rate: r, years: y, monthly, ...payOff(a, r, monthly)! };
}
