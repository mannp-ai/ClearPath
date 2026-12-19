import type { Metadata } from 'next';
import Link from 'next/link';
import { CmsPage } from '@/components/site';
import { getContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Refunds and cancellation | ClearPath', description: 'Full refund of a ClearPath Pro pass within 7 days of paying. Nothing renews automatically.' };

// Required before selling: fill these in here, or publish the page in the admin panel. Until then the lines are left off and support is the only contact.
const GRIEVANCE_OFFICER = ''; // name, designation, email
const BUSINESS = ''; // registered legal name, address

const H = ({ children }: { children: React.ReactNode }) => <h2 className="font-head pt-4 text-2xl font-semibold">{children}</h2>;

export default async function RefundsPage() {
  const fallback = (
    <>
      <p className="mb-8 max-w-2xl text-lg text-[#4a5361]">You can get a full refund of a Pro pass if you ask within 7 days of paying.</p>
      <div className="space-y-4 text-[#2b3140]">
        <H>1. What you are buying</H>
        <p>ClearPath Pro is a one-time pass, paid in Indian rupees through Razorpay: ₹100 for 30 days, or ₹799 for 365 days.</p>
        <p>A pass does not renew by itself, and we do not take money again. If you buy another pass while Pro is active, the new days are added after your current ones. The Free plan costs nothing and needs no card or UPI.</p>

        <H>2. Cancelling</H>
        <p>There is nothing to cancel to stop future charges, because there are none. When your pass ends, your account moves to Free and your loans stay in it.</p>

        <H>3. Refunds</H>
        <p><strong>Within 7 days of paying</strong> we refund the full amount. You do not need to give a reason. After 7 days the payment is not refunded, except in the cases below.</p>
        <p>We also refund in full, at any time, if:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>you were charged twice for the same pass;</li>
          <li>money was taken but Pro was not switched on, and we cannot switch it on;</li>
          <li>we stop offering Pro, or a Pro feature you paid for, before your pass ends.</li>
        </ul>
        <p>When we refund a pass, Pro ends for that account. Deleting your account does not refund a pass automatically, so ask for the refund first. Nothing here limits any right you have under Indian consumer law.</p>

        <H>4. How to ask for a refund</H>
        <p>Contact us through <Link href="/contact" className="font-semibold underline">Contact Us</Link>. Include:</p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>the email address on your ClearPath account;</li>
          <li>the date and amount of the payment;</li>
          <li>the Razorpay payment ID, which starts with <code>pay_</code>, if you have it.</li>
        </ol>
        <p>Never send your card number, UPI PIN or password.</p>
        <p>We confirm we received your request within 48 hours and settle it within one month. An approved refund goes back to the method you paid with. Razorpay usually processes it in 3–5 working days, and your bank may take another 5–7 working days.</p>

        {GRIEVANCE_OFFICER && <><H>Complaints</H><p>Grievance officer: {GRIEVANCE_OFFICER}.</p></>}
        {BUSINESS && <p>Business: {BUSINESS}, India.</p>}
        <p className="pt-4 text-sm text-[#55606e]">Effective date: 19 December 2026. Questions: feedback@clearpath.cv.</p>
      </div>
    </>
  );
  // Publishing the page "refunds" in the admin panel replaces the built-in text.
  return <CmsPage page={(await getContent('page', 'refunds')) ?? undefined} title="Refunds and cancellation" fallback={fallback} />;
}
