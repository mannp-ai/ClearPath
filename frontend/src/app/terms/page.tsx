import { CmsPage, RichText } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

export const generateMetadata = () => contentMetadata('page', 'terms', 'Terms of Use', 'The terms for using ClearPath: estimates, accounts, Pro passes, refunds and your responsibilities.');

const FALLBACK_TERMS = `Effective date: 19 December 2026

These terms apply when you use ClearPath. By creating an account or using the site, you agree to them.

## 1. What ClearPath is
ClearPath is a planning and learning tool for people with student loans. It is not a bank, lender, loan servicer, or registered financial, tax or legal adviser. It does not lend money or take loan payments.

## 2. Results are estimates
Payoff dates, interest totals and comparisons are calculated from the figures you enter and from general rules. Your lender or servicer's records decide what you actually owe. Check with them before you act, especially before refinancing a federal loan.

## 3. Your account
You must give a working email address, keep your sign-in details private and enter information that is yours to enter. If you are under 18, you need a parent or guardian's permission.

## 4. Acceptable use
Do not try to get into another person's account, get around limits or access controls, upload harmful files, or use the service to break the law. We may suspend an account that does.

## 5. Free and Pro
ClearPath is free to start. Pro is a one-time pass for 30 days or one year, paid through Razorpay. It does not renew automatically. Prices are shown on the [Pricing](/pricing) page before you pay.

## 6. Refunds
Refunds and cancellation are covered by our [refund terms](/refunds), including a full refund if you ask within 7 days of paying.

## 7. Availability and responsibility
We work to keep ClearPath accurate and available, but we do not promise that it will never have errors or interruptions. To the extent the law allows, we are not responsible for losses from decisions made only on an estimate. Nothing in these terms removes rights you have as a consumer.

## 8. Changes and contact
We may update these terms and will change the date above when we do. Questions can go to feedback@clearpath.cv or [Contact Us](/contact).`;

export default async function TermsPage() {
  return (
    <CmsPage
      page={await getContent('page', 'terms')}
      title="Terms of Use"
      fallback={<RichText source={FALLBACK_TERMS} />}
    />
  );
}
