import type { Metadata } from 'next';
import { Star } from 'lucide-react';
import { ReviewForm } from '@/components/forms';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = {
  title: 'Reviews & Testimonials | ClearPath',
  description: 'Feedback from people who use ClearPath, published with their permission.',
};

function Stars({ rating }: { rating: number }) {
  if (!rating) return null;
  return (
    <div className="mb-3 flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-4 w-4 ${n <= rating ? 'fill-[#0f3d32] text-[#0f3d32]' : 'text-[#d5ded9]'}`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export default async function TestimonialsPage() {
  const items = await listContent('testimonial');
  return (
    <SitePage title="Reviews" intro="Feedback from people who use ClearPath, published with their permission.">
      {items === null ? (
        <Notice>{LOAD_FAILED}</Notice>
      ) : items.length === 0 ? (
        <Notice>No reviews have been published yet. Be the first to share your experience below.</Notice>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2">
          {items.map((t) => (
            <li key={t._id}>
              <figure className="cp-card flex h-full flex-col p-6">
                <Stars rating={t.rating} />
                {t.title && <h2 className="font-head mb-2 text-lg font-semibold text-[#0b0f1a]">{t.title}</h2>}
                <blockquote className="flex-1 whitespace-pre-line text-[#2b3140]">{t.body}</blockquote>
                <figcaption className="mt-4 text-sm font-semibold text-[#0f3d32]">{t.authorName}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="leave-review" className="mt-14 border-t border-[#e5e8ee] pt-10">
        <h2 id="leave-review" className="font-head text-2xl font-semibold">Share your review</h2>
        <p className="mt-2 mb-6 max-w-2xl text-sm text-[#4a5361]">
          Used ClearPath to plan your loans? Let us know how it helped. Reviews are checked by our team before they appear here.
        </p>
        <ReviewForm />
      </section>
    </SitePage>
  );
}
