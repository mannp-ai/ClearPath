import Decimal from 'decimal.js';
import { Router } from 'express';
import { z } from 'zod';
import { compareStrategies } from '../services/finance/repayment';
import { authMiddleware } from '../middleware/auth';
import { LoanType } from '../types/finance';
import { serializeDecimalValues } from '../utils/serialize';
import { isIsoCurrency, mixedCurrencies, MIXED_CURRENCY_ERROR } from '../utils/currency';

const router = Router();

const loanSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(100),
  balance: z.number().positive().max(10000000),
  interest_rate: z.number().min(0).max(100),
  minimum_payment: z.number().positive().max(1000000),
  loan_type: z.enum(['Federal', 'Private', 'Unknown']).optional(),
  currency: z.string().refine(isIsoCurrency, 'Unsupported currency').optional(),
});

const compareSchema = z.object({
  loans: z.array(loanSchema).min(1).max(50),
  extra_monthly_payment: z.number().min(0).max(100000).optional(),
});

router.post('/repayment/compare', authMiddleware, (req, res) => {
  const parsed = compareSchema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Validation failed', details: parsed.error.flatten() });
  const { loans, extra_monthly_payment } = parsed.data;
  if (mixedCurrencies(loans)) return res.status(422).json({ error: MIXED_CURRENCY_ERROR });
  const financeLoans = loans.map((loan) => ({
    ...loan,
    loan_type: loan.loan_type === 'Federal'
      ? LoanType.FEDERAL
      : loan.loan_type === 'Private'
        ? LoanType.PRIVATE
        : loan.loan_type === 'Unknown'
          ? LoanType.UNKNOWN
          : undefined,
  }));
  const result = compareStrategies(financeLoans, new Decimal(extra_monthly_payment ?? 0));
  // The month-by-month per-loan breakdown is never shown and is the bulk of the response, so it is not sent.
  for (const plan of [result.baseline, result.avalanche, result.snowball]) {
    for (const month of plan.schedule) month.loans_detail = [];
  }
  res.json(serializeDecimalValues(result));
});

export const repaymentRouter = router;
