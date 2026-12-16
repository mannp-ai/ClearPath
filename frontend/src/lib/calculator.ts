// One-loan estimate for visitors. Arithmetic comes from learnMath, which a test holds to the repayment engine.
import { monthlyPayment, payOff } from './learnMath';

export const CARRY_KEY = 'clearpath-calc'; // figures a visitor chose to take into a new account

export function estimate(amount: string, rate: string, years: string) {
  const a = Number(amount), r = Number(rate), y = Number(years);
  if (amount === '' || !(a >= 100 && a <= 1_000_000)) return { error: 'Enter a loan amount from $100 to $1,000,000.' };
  if (rate === '' || !(r >= 0 && r <= 30)) return { error: 'Enter an interest rate from 0% to 30%.' };
  if (!Number.isInteger(y) || y < 1 || y > 30) return { error: 'Choose a term from 1 to 30 years.' };
  const monthly = monthlyPayment(a, r, y);
  return { amount: a, rate: r, years: y, monthly, ...payOff(a, r, monthly)! };
}
