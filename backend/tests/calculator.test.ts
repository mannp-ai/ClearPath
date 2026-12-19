import { estimate } from '../../frontend/src/lib/calculator';

describe('public loan calculator', () => {
  it('estimates a level payment', () => {
    const r = estimate('10000', '6', '10');
    expect(r).toMatchObject({ months: 120 });
    expect((r as { monthly: number }).monthly).toBeCloseTo(111.03, 2);
    expect((estimate('1200', '0', '1') as { total: number }).total).toBeCloseTo(1200, 2);
  });

  it('rejects bad input', () => {
    for (const [a, r, y] of [['', '6', '10'], ['-5', '6', '10'], ['1000', '', '10'], ['1000', '99', '10'], ['1000', '6', '0'], ['abc', '6', '10']]) {
      expect(estimate(a, r, y)).toHaveProperty('error');
    }
  });
});

it('sizes the amount limits to the chosen currency', () => {
  expect(estimate('500', '6', '10', 'INR')).toEqual({ error: 'Enter a loan amount from ₹2,000 to ₹10,000,000.' });
  expect(estimate('5000000', '6', '10', 'INR')).toHaveProperty('monthly');
});

it('adds simple moratorium interest before the EMIs start', () => {
  expect(estimate('1000000', '11', '10', 'INR', '30')).toMatchObject({ amount: 1000000, owed: 1275000 });
  expect((estimate('1000000', '11', '10', 'INR', '30') as { monthly: number }).monthly).toBeCloseTo(17563, 0);
  expect(estimate('1000000', '11', '10', 'INR', '200')).toHaveProperty('error');
});
