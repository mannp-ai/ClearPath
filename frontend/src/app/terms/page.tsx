import { CmsPage, RichText } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

export const generateMetadata = () => contentMetadata('page', 'terms', 'Terms of Use', 'ClearPath Terms of Use');

const FALLBACK_TERMS = `Last updated: December 2026

By using ClearPath, you agree to these terms. ClearPath is an educational and repayment-planning tool designed to help you compare student loan options.

## Estimates only — not financial advice
- ClearPath is not a bank, lender, loan servicer, or registered financial, tax, or legal adviser.
- All payoff dates, interest totals, federal plan projections, and refinancing comparisons are estimates based on the numbers you enter and general rules.
- Always confirm exact balances, eligibility, and terms directly with your loan servicer before making financial decisions or refinancing federal loans.

## Accounts and acceptable use
- You are responsible for keeping your login credentials secure and for the accuracy of the figures you enter.
- Do not attempt to bypass rate limits, access controls, or upload malicious files through public forms.

## Pro passes and payments
- ClearPath is free to start. Optional Pro passes are one-time purchases (such as 30-day or 1-year access) with no automatic renewal.
- When a Pro pass expires, your account returns to the Free plan and your saved loan data remains intact.

## Changes to these terms
We may update these terms as ClearPath evolves. Continued use of the site after updates means you accept the revised terms. If you have questions, contact us through Customer Support.`;

export default async function TermsPage() {
  return (
    <CmsPage
      page={await getContent('page', 'terms')}
      title="Terms of Use"
      fallback={<RichText source={FALLBACK_TERMS} />}
    />
  );
}
