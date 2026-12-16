import type { MetadataRoute } from 'next';
import { listContent } from '@/lib/cms';

const SITE = 'https://www.clearpath.cv';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, jobs, lessons] = await Promise.all([listContent('post'), listContent('job'), listContent('lesson')]);
  return [
    ...['', '/about', '/learn', '/learn/roadmap', '/product', '/insights', '/careers', '/contact', '/partners', '/testimonials', '/faqs', '/privacy', '/terms'].map((path) => ({ url: `${SITE}${path}` })),
    ...(posts ?? []).map((p) => ({ url: `${SITE}/insights/${p.slug}`, lastModified: p.updatedAt })),
    ...(jobs ?? []).map((j) => ({ url: `${SITE}/careers/${j.slug}`, lastModified: j.updatedAt })),
    ...(lessons ?? []).map((l) => ({ url: `${SITE}/learn/${l.slug}`, lastModified: l.updatedAt })),
  ];
}
