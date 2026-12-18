import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactForm } from '@/components/forms';
import { SitePage } from '@/components/site';

export const metadata: Metadata = { title: 'Customer support | ClearPath', description: 'Send the ClearPath team feedback, report a problem, or ask about school and employer partnerships.' };

export default function ContactPage() {
  return (
    <SitePage title="Customer support" intro="Need help with ClearPath, found a problem, or have feedback? Send us a message. We cannot answer questions about your own loan; your servicer can.">
      <ContactForm />
      <p className="mt-6 text-sm text-[#55606e]">For questions about your actual loan, payments or forgiveness, contact your loan servicer. Common questions are answered in the <Link className="underline" href="/faqs">FAQs</Link>.</p>
    </SitePage>
  );
}
