import { repaymentReport } from '../src/services/reports/reports';

describe('PDF report currency', () => {
  it('writes non-USD amounts with ISO codes, not symbols the PDF font cannot show', () => {
    const scenario = {
      name: 'Euro plan', strategy: 'avalanche', extraPayment: 50,
      loanSnapshot: [{ name: 'Study loan', type: 'Private', currency: 'EUR', balance: 10000, interest_rate: 5, minimum_payment: 150 }],
      results: { total_debt: 10000, total_minimum_payment: 150 },
    };
    const pdf = repaymentReport(scenario as never, 'a@example.com').toString('latin1');
    expect(pdf).toContain('EUR');
    expect(pdf).not.toContain('?10');
  });
});
