// A starting point for borrowers who cannot find their minimum payment: the payment that would clear the
// balance in ten years (the standard federal term). It is an estimate, never presented as the lender's figure.
export function estimateMinimumPayment(balance: number, annualRatePercent: number, months = 120): number | null {
  if (!(balance > 0) || !(annualRatePercent >= 0) || annualRatePercent > 100) return null;
  const monthlyRate = annualRatePercent / 1200;
  const payment = monthlyRate === 0 ? balance / months : (balance * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
  return Math.max(0.01, Math.round(payment * 100) / 100);
}
