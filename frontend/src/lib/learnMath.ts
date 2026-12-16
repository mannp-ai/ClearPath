// Illustrations for lessons only. Real plans use the repayment engine on the server; a test keeps these in step with it.
export function payOff(balance: number, annualRate: number, payment: number) {
  let left = balance, interest = 0, months = 0;
  while (left > 0.005 && months < 1200) {
    const charge = Math.round(left * annualRate / 12) / 100;
    if (payment <= charge) return null; // never paid off
    left = Math.round((left + charge - Math.min(payment, left + charge)) * 100) / 100;
    interest += charge; months += 1;
  }
  return { months, interest: Math.round(interest * 100) / 100, total: Math.round((balance + interest) * 100) / 100 };
}

// Level monthly payment that clears `balance` in `years`.
export function monthlyPayment(balance: number, annualRate: number, years: number) {
  const n = years * 12, r = annualRate / 1200;
  return Math.ceil((r ? (balance * r) / (1 - (1 + r) ** -n) : balance / n) * 100) / 100;
}
