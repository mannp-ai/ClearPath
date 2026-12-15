// The estimate helper behind the loan form's "Estimate it" button (pure function, tested like the currency helpers).
import { estimateMinimumPayment } from '../../frontend/src/lib/loan-help';

describe('estimateMinimumPayment', () => {
  it('matches the standard 10-year payment', () => {
    expect(estimateMinimumPayment(10000, 6)).toBeCloseTo(111.02, 2);
    expect(estimateMinimumPayment(45000, 7.54)).toBeCloseTo(535.1, 1);
  });

  it('splits the balance evenly when there is no interest', () => {
    expect(estimateMinimumPayment(12000, 0)).toBe(100);
  });

  it.each([[0, 5], [-100, 5], [1000, -1], [1000, 101], [NaN, 5], [1000, NaN]])('returns null for balance %p and rate %p', (balance, rate) => {
    expect(estimateMinimumPayment(balance, rate)).toBeNull();
  });
});
