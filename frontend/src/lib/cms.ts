import { connection } from 'next/server';

// Shared CMS types and the server-side reader for published content.
export type ContentType = 'page' | 'post' | 'job' | 'partner' | 'testimonial' | 'faq' | 'lesson';

export type Content = {
  _id: string; type: ContentType; slug: string; title: string; summary: string; body: string; category: string; image: string; url: string;
  location: string; employmentType: string; authorName: string; consent: boolean; verified: boolean; order: number;
  status: 'draft' | 'published'; publishedAt?: string; updatedAt: string; seoTitle: string; seoDescription: string;
  stage: number; minutes: number; takeaways: string; related: string; tool: string; sources: string; reviewedAt: string;
};

export const mediaUrl = (key: string) => `/api/v1/cms/public/media/${key}`;

// Pages are rendered on the server and never cached, so publishing and unpublishing show at once.
// null means "could not be loaded", which pages say honestly instead of pretending there is nothing.
async function read<T>(path: string): Promise<T | null> {
  await connection(); // per request, never prerendered at build
  const base = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
  try {
    const res = await fetch(`${base}/api/v1/cms/public/${path}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (res.status === 404) return {} as T;
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export const listContent = async (type: ContentType, category?: string) =>
  (await read<{ items: Content[] }>(`content?type=${type}${category ? `&category=${encodeURIComponent(category)}` : ''}`))?.items ?? null;

// undefined = not published; null = could not be loaded.
export async function getContent(type: ContentType, slug: string): Promise<Content | null | undefined> {
  const data = await read<{ item?: Content }>(`content/${type}/${encodeURIComponent(slug)}`);
  return data === null ? null : data.item;
}

export async function contentMetadata(type: ContentType, slug: string, title: string, description: string) {
  const item = await getContent(type, slug);
  return {
    title: item?.seoTitle || `${item?.title || title} | ClearPath`,
    description: item?.seoDescription || item?.summary || description,
    openGraph: item?.image ? { images: [mediaUrl(item.image)] } : undefined,
  };
}
