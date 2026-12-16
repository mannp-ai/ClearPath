import type { Metadata } from 'next';
import Link from 'next/link';
import { LOAD_FAILED, Notice, Picture, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Insights | ClearPath', description: 'Articles about student loans, repayment, refinancing and money basics.' };

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const all = await listContent('post');
  const categories = [...new Set((all ?? []).map((p) => p.category).filter(Boolean))];
  const posts = (all ?? []).filter((p) => !category || p.category === category);
  const chip = (label: string, href: string, active: boolean) => <Link key={label} href={href} aria-current={active ? 'page' : undefined} className={active ? 'cp-btn-primary' : 'cp-btn-secondary'}>{label}</Link>;
  return (
    <SitePage title="Insights" intro="Plain-language articles about student loans, repayment strategies, refinancing and money basics.">
      {categories.length > 0 && <nav aria-label="Article categories" className="mb-6 flex flex-wrap gap-2">{chip('All', '/insights', !category)}{categories.map((c) => chip(c, `/insights?category=${encodeURIComponent(c)}`, c === category))}</nav>}
      {all === null ? <Notice>{LOAD_FAILED}</Notice> : posts.length === 0 ? <Notice>No articles have been published yet.</Notice> : (
        <ul className="grid gap-5 sm:grid-cols-2">
          {posts.map((post) => (
            <li key={post._id} className="cp-card overflow-hidden">
              <Picture item={post} className="h-44 w-full object-cover" />
              <div className="p-5"><h2 className="font-head text-xl font-semibold"><Link href={`/insights/${post.slug}`} className="underline-offset-4 hover:underline">{post.title}</Link></h2><p className="mt-2 text-sm text-[#4a5361]">{post.summary}</p></div>
            </li>
          ))}
        </ul>
      )}
    </SitePage>
  );
}
