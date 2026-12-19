import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { ContactForm } from '@/components/forms';
import { RichText, SitePage } from '@/components/site';
import { getContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Contact Us | ClearPath', description: 'Send the ClearPath team feedback, report a problem, or ask about school and employer partnerships.' };

export default async function ContactPage() {
  // Publishing the page "contact" changes the heading and adds details such as the business address.
  const page = await getContent('page', 'contact');
  return (
    <SitePage title={page?.title || 'Contact Us'} intro={page?.summary || 'Need help with ClearPath, found a problem, or have feedback? Send us a message. We cannot answer questions about your own loan; your servicer can.'}>
      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <a href="mailto:feedback@clearpath.cv" className="cp-card flex items-center gap-4 border-[#d5ded9] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#d8f2a7] text-[#0a2e25]">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#55606e]">Email us</p>
            <p className="font-head truncate text-base font-semibold text-[#0f3d32] underline-offset-4 hover:underline">feedback@clearpath.cv</p>
          </div>
        </a>
        <a href="https://www.instagram.com/get.clearpath/" target="_blank" rel="noopener noreferrer" className="cp-card flex items-center gap-4 border-[#d5ded9] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0f3d32] text-[#d8f2a7]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#55606e]">Instagram</p>
            <p className="font-head truncate text-base font-semibold text-[#0f3d32] underline-offset-4 hover:underline">@get.clearpath</p>
          </div>
        </a>
      </div>
      {page?.body && <div className="mb-8"><RichText source={page.body} /></div>}
      <ContactForm />
      <p className="mt-6 text-sm text-[#55606e]">For questions about your actual loan, payments or forgiveness, contact your loan servicer. Common questions are answered in the <Link className="underline" href="/faqs">FAQs</Link>.</p>
    </SitePage>
  );
}
