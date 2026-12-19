import { cache } from 'react';

// Shared CMS types and the server-side reader for published content.
export type ContentType = 'page' | 'post' | 'job' | 'partner' | 'testimonial' | 'faq' | 'lesson' | 'team';

export type Content = {
  _id: string; type: ContentType; slug: string; title: string; summary: string; body: string; category: string; image: string; url: string;
  location: string; employmentType: string; authorName: string; rating: number; consent: boolean; verified: boolean; order: number;
  status: 'draft' | 'published'; publishedAt?: string; updatedAt: string; seoTitle: string; seoDescription: string;
  stage: number; minutes: number; takeaways: string; related: string; tool: string; sources: string; reviewedAt: string;
};

export const mediaUrl = (key: string) => `/api/v1/cms/public/media/${key}`;

// Published content is cached for a minute, so publishing and unpublishing show within 60 seconds.
// null means "could not be loaded", which pages say honestly instead of pretending there is nothing.
async function read<T>(path: string): Promise<T | null> {
  const base = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:4000')).replace(/\/+$/, '');
  // A failed read is retried once without the cache. That also keeps a build-time failure (backend asleep or down)
  // from being baked into the page: an uncached fetch makes the page render per request instead.
  for (const cache of [{ next: { revalidate: 60 } }, { cache: 'no-store' as const }]) {
    try {
      const res = await fetch(`${base}/api/v1/cms/public/${path}`, { ...cache, signal: AbortSignal.timeout(3000) });
      if (res.status === 404) return {} as T;
      if (res.ok) return (await res.json()) as T;
    } catch {
      /* try again, then report "could not be loaded" */
    }
  }
  return null;
}

export const listContent = cache(async (type: ContentType, category?: string) =>
  (await read<{ items: Content[] }>(`content?type=${type}${category ? `&category=${encodeURIComponent(category)}` : ''}`))?.items ?? null);

// undefined = not published; null = could not be loaded.
export const getContent = cache(async (type: ContentType, slug: string): Promise<Content | null | undefined> => {
  const data = await read<{ item?: Content }>(`content/${type}/${encodeURIComponent(slug)}`);
  return data === null ? null : data.item;
});

export async function contentMetadata(type: ContentType, slug: string, title: string, description: string) {
  const item = await getContent(type, slug);
  return {
    title: item?.seoTitle || `${item?.title || title} | ClearPath`,
    description: item?.seoDescription || item?.summary || description,
    // Only set when there is a picture: an empty value would drop the site-wide preview image.
    ...(item?.image ? { openGraph: { images: [mediaUrl(item.image)] } } : {}),
  };
}
