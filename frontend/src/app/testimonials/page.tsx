import type { Metadata } from 'next';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Testimonials | ClearPath', description: 'Feedback from people who use ClearPath, published with their permission.' };

export default async function TestimonialsPage() {
  const items = await listContent('testimonial');
  return (
    <SitePage title="Testimonials" intro="Feedback from people who use ClearPath, published with their permission.">
      {items === null ? <Notice>{LOAD_FAILED}</Notice> : items.length === 0 ? <Notice>No testimonials have been published yet.</Notice> : (
        <ul className="space-y-5">
          {items.map((t) => <li key={t._id}><figure className="cp-card p-6"><blockquote className="whitespace-pre-line">{t.body}</blockquote><figcaption className="mt-3 text-sm font-semibold">{t.authorName}</figcaption></figure></li>)}
        </ul>
      )}
    </SitePage>
  );
}
