import type { MetadataRoute } from 'next';
import { listContent } from '@/lib/cms';

const SITE = 'https://www.clearpath.cv';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, lessons] = await Promise.all([listContent('post'), listContent('lesson')]);
  return [
    ...['', '/about', '/learn', '/learn/roadmap', '/blog', '/calculator', '/product', '/pricing', '/testimonials', '/contact', '/faqs', '/privacy', '/terms', '/refunds'].map((path) => ({ url: `${SITE}${path}` })),
    ...(posts ?? []).map((p) => ({ url: `${SITE}/insights/${p.slug}`, lastModified: p.updatedAt })),
    ...(lessons ?? []).map((l) => ({ url: `${SITE}/learn/${l.slug}`, lastModified: l.updatedAt })),
  ];
}
