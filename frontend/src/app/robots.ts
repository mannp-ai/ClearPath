import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/overview', '/loans', '/settings'] }, sitemap: 'https://www.clearpath.cv/sitemap.xml' };
}
