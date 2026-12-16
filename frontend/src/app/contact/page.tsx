import type { Metadata } from 'next';
import Link from 'next/link';
import { ContactForm } from '@/components/forms';
import { SitePage } from '@/components/site';

export const metadata: Metadata = { title: 'Contact | ClearPath', description: 'Send the ClearPath team a message.' };

export default function ContactPage() {
  return (
    <SitePage title="Contact us" intro="Questions about your account or the product? Send us a message.">
      <ContactForm />
      <p className="mt-6 text-sm text-[#55606e]">For questions about your actual loan, payments or forgiveness, contact your loan servicer. Common questions are answered in the <Link className="underline" href="/faqs">FAQs</Link>.</p>
    </SitePage>
  );
}
