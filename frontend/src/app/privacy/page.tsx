import { CmsPage, RichText } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

export const generateMetadata = () => contentMetadata('page', 'privacy', 'Privacy Policy', 'What ClearPath collects, why, who handles it and what you can ask us to do with your data.');

const FALLBACK_PRIVACY = `Effective date: 20 December 2026

This policy explains what ClearPath collects, why we collect it, who handles it for us and what you can ask us to do with it. It applies to clearpath.cv and to your ClearPath account.

## 1. What we collect
- Account details: your email address, your name if you give it, your country and currency, and either a scrambled (hashed) version of your password or your Google account identifier.
- Loan details you type in: balances, interest rates, minimum payments, and the plans, comparisons and reminders you save.
- Messages you send us: contact messages, reviews you submit, and job applications including your resume.
- Payment records: if you buy Pro, the order and payment reference, the amount and the date.
- Security records: basic technical information such as IP address, used to protect accounts and stop abuse.
- Visit counts: how often each page is opened and which website or campaign the visit came from. These are daily totals, not a record about you.
- Where you first came from: if you arrive from another website or a campaign link and later sign up, we save that name (for example "instagram.com") with your account.
- Error reports: what broke and on which page, with email addresses and long numbers removed.
- Feedback you send: your rating and message, linked to your account if you are signed in.

## 2. What we do not collect
We do not ask for your bank login, loan servicer password, Social Security number, Aadhaar number or UPI PIN. We do not run credit checks. Card and UPI details are entered with Razorpay and do not reach our servers.

## 3. How we use it
- To run your account and calculate your repayment results.
- To send account emails, such as verification and password reset, and to answer you.
- To give you Pro access after a payment and to handle refunds.
- To keep the service secure and to meet legal duties.

We do not sell your personal data and we do not show advertising.

## 4. Who handles it for us
We use these providers, each only for its part of the service:
- Vercel and Render, which host the website and server.
- MongoDB Atlas, which hosts our database.
- Brevo, which sends our emails.
- Razorpay, which processes payments.
- Google, if you choose to sign in with Google, or if you allow Google Analytics when we ask.

Some of these providers store data outside India.

## 5. Cookies
We use cookies that are needed to keep you signed in and protect your account. One small cookie, kept for 30 days, remembers which website or campaign you first came from. We also keep our own anonymous daily counts, such as pages viewed, the type of device and browser, and how fast pages load. They are not linked to you. We do not use advertising cookies. Google Analytics cookies are set only if you choose Allow, and you can change that choice on this page. The Razorpay payment window may set its own cookies.

## 6. How long we keep it
We keep your account and loan details while your account is open. You can delete your account in [Settings](/settings), which removes your account, loans, saved plans, reminders and feedback. Messages and job applications you sent us are removed when you ask. Payment and security records may be kept where the law or fraud prevention requires it.

## 7. Your choices
You can see and correct your details in the app, delete your account, or ask us for a copy of your data or to remove something you sent us. If you are under 18, use ClearPath only with a parent or guardian's permission.

## 8. Security
Connections are encrypted, passwords are stored hashed and each account can only reach its own records. No online service can promise perfect security.

## 9. Changes and contact
If this policy changes, we will update the date above. For privacy questions or complaints, email feedback@clearpath.cv or use [Contact Us](/contact).`;

export default async function PrivacyPage() {
  return (
    <CmsPage
      page={await getContent('page', 'privacy')}
      title="Privacy Policy"
      fallback={<RichText source={FALLBACK_PRIVACY} />}
    />
  );
}
