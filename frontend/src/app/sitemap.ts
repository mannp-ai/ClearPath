import type { MetadataRoute } from 'next';
import { STARTER_POSTS } from '@/lib/blog';
import { listContent } from '@/lib/cms';

const SITE = 'https://www.clearpath.cv';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, lessons] = await Promise.all([listContent('post'), listContent('lesson')]);
  return [
    ...['', '/about', '/learn', '/learn/roadmap', '/blog', '/calculator', '/loan-rules', '/start', '/product', '/pricing', '/testimonials', '/partners', '/careers', '/contact', '/faqs', '/privacy', '/terms', '/refunds', '/editorial-standards'].map((path) => ({ url: `${SITE}${path}` })),
    ...(posts ?? []).map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: p.updatedAt })),
    ...STARTER_POSTS.filter((s) => !posts?.some((p) => p.slug === s.slug)).map((s) => ({ url: `${SITE}/blog/${s.slug}`, lastModified: s.publishedAt })),
    ...(lessons ?? []).map((l) => ({ url: `${SITE}/learn/${l.slug}`, lastModified: l.updatedAt })),
  ];
}
