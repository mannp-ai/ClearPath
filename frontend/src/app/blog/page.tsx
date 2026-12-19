import type { Metadata } from 'next';
import Link from 'next/link';
import { Picture, SitePage } from '@/components/site';
import { BLOG_CATEGORIES, STARTER_POSTS } from '@/lib/blog';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = {
  title: 'Blog & Insights | ClearPath',
  description: 'Articles, industry updates, knowledge-sharing guides, and company news from ClearPath.',
};

type Props = { searchParams: Promise<{ category?: string }> };

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';

export default async function BlogPage({ searchParams }: Props) {
  const { category } = await searchParams;
  const cmsPosts = (await listContent('post')) ?? [];
  const cmsSlugs = new Set(cmsPosts.map((p) => p.slug));
  const posts = [
    ...cmsPosts.map((p) => ({
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      category: p.category || 'Articles',
      authorName: p.authorName || 'ClearPath Team',
      publishedAt: p.publishedAt || p.updatedAt,
      image: p.image,
    })),
    ...STARTER_POSTS.filter((p) => !cmsSlugs.has(p.slug)).map((p) => ({ ...p, image: '' })),
  ];

  const categories = [...new Set([...BLOG_CATEGORIES, ...posts.map((p) => p.category).filter(Boolean)])];
  const activeCategory = category && categories.includes(category) ? category : '';
  const visible = activeCategory ? posts.filter((p) => p.category === activeCategory) : posts;

  return (
    <SitePage
      title="Blog & Insights"
      intro="Articles, industry updates, knowledge-sharing guides, and company news from ClearPath."
    >
      <nav aria-label="Blog categories" className="mb-8 flex flex-wrap gap-2">
        <Link href="/blog" className={!activeCategory ? 'cp-btn-primary' : 'cp-btn-secondary'}>
          All
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat}
            href={`/blog?category=${encodeURIComponent(cat)}`}
            className={activeCategory === cat ? 'cp-btn-primary' : 'cp-btn-secondary'}
          >
            {cat}
          </Link>
        ))}
      </nav>

      <ul className="grid gap-5 sm:grid-cols-2">
        {visible.map((post) => (
          <li key={post.slug}>
            <article className="cp-card flex h-full flex-col p-6">
              {post.image && <Picture item={{ image: post.image, title: post.title }} className="mb-4 h-44 w-full rounded-lg object-cover" />}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-[#d8f2a7] px-2.5 py-0.5 font-semibold text-[#0a2e25]">{post.category}</span>
                {post.publishedAt && <span className="text-[#55606e]">{formatDate(post.publishedAt)}</span>}
              </div>
              <h2 className="font-head mt-3 text-xl font-semibold text-[#0b0f1a]">
                <Link href={`/blog/${post.slug}`} className="underline-offset-4 hover:underline">
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4a5361]">{post.summary}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#eef0ec] pt-3 text-xs text-[#55606e]">
                <span>{post.authorName}</span>
                <Link href={`/blog/${post.slug}`} className="font-semibold text-[#0f3d32] underline-offset-4 hover:underline">
                  Read article &rarr;
                </Link>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </SitePage>
  );
}
