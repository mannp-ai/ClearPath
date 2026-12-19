import { CmsPage, RichText } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

export const generateMetadata = () => contentMetadata('page', 'privacy', 'Privacy Policy', 'ClearPath Privacy Policy');

const FALLBACK_PRIVACY = `Last updated: December 2026

ClearPath helps you organize your student loans and compare repayment estimates. We collect only what is needed to run the service and never sell your personal data.

## Information we collect
- Account details: your email address, name (if provided), authentication details (password hash or Google sign-in ID), and preferences such as country and currency.
- Loan and planning data: loan balances, interest rates, minimum payments, scenarios, and saved plans that you choose to enter.
- Public forms: messages sent through Customer Support, job applications (including uploaded PDF resumes), and reviews submitted with your permission.
- Payment records: if you purchase a Pro pass, payment processing is handled by Razorpay and we store order references needed to activate your pass.

## What we do not ask for
ClearPath does not connect to your bank account, run credit checks, or ask for Social Security, Aadhaar, or loan servicer login credentials.

## How we use your information
- To calculate your repayment schedules, federal plan comparisons, and refinancing estimates.
- To send account verification, password reset, or support replies you request.
- To maintain security, prevent abuse, and keep audit logs for administrative actions.

## Your choices and deletion
You can update your preferences or delete your saved loans and account data from your account settings. For privacy questions, reach out via our Customer Support page.`;

export default async function PrivacyPage() {
  return (
    <CmsPage
      page={await getContent('page', 'privacy')}
      title="Privacy Policy"
      fallback={<RichText source={FALLBACK_PRIVACY} />}
    />
  );
}
