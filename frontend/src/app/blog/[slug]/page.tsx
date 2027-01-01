import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { JsonLd } from '@/components/json-ld';
import { Picture, RichText, SitePage } from '@/components/site';
import { STARTER_POSTS } from '@/lib/blog';
import { contentMetadata, getContent } from '@/lib/cms';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const starter = STARTER_POSTS.find((p) => p.slug === slug);
  if (starter) {
    // Long titles get cut off in search results, so the brand is dropped from them.
    return { title: starter.title.length > 48 ? starter.title : `${starter.title} | ClearPath`, description: starter.description ?? starter.summary };
  }
  return contentMetadata('post', slug, 'Blog', 'ClearPath articles and updates');
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const cmsPost = await getContent('post', slug);
  const post = cmsPost ?? STARTER_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  const published = 'publishedAt' in post && post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '';
  // Same category first, then the posts that follow this one, so every article gets linked from somewhere.
  const at = STARTER_POSTS.findIndex((p) => p.slug === slug);
  const related = [...STARTER_POSTS.slice(at + 1), ...STARTER_POSTS.slice(0, at + 1)]
    .filter((p) => p.slug !== slug && p.category !== 'Company news')
    .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
    .slice(0, 3);
  const meta = [post.category, post.authorName, published].filter(Boolean).join(' · ');

  return (
    <SitePage title={post.title} intro={post.summary}>
      <Breadcrumbs trail={[['Home', '/'], ['Blog', '/blog'], [post.title, `/blog/${slug}`]]} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.summary, datePublished: 'publishedAt' in post ? post.publishedAt : undefined, author: { '@type': 'Organization', name: 'ClearPath' }, publisher: { '@type': 'Organization', name: 'ClearPath', logo: { '@type': 'ImageObject', url: 'https://www.clearpath.cv/apple-icon.png' } }, mainEntityOfPage: `https://www.clearpath.cv/blog/${slug}` }} />
      {meta && <p className="mb-6 text-sm font-medium text-[#0f3d32]">{meta}</p>}
      {'image' in post && post.image && <Picture item={{ image: post.image, title: post.title }} className="mb-8 w-full rounded-xl" />}
      <RichText source={post.body} />
      <aside className="mt-10 rounded-2xl bg-[#eef8dc] p-6">
        <h2 className="font-head text-xl font-semibold">Check it with your own numbers</h2>
        <p className="mt-1 text-[#4a5361]">The <Link href="/calculator" className="font-semibold text-[#0f3d32] underline">loan calculator</Link> is free and needs no account. For subsidies, tax and prepayment, see the <Link href="/loan-rules" className="font-semibold text-[#0f3d32] underline">education loan rules</Link>.</p>
        <h2 className="font-head mt-5 text-lg font-semibold">Read next</h2>
        <ul className="mt-2 space-y-1">
          {related.map((p) => <li key={p.slug}><Link href={`/blog/${p.slug}`} className="inline-flex min-h-6 items-center underline underline-offset-4">{p.title}</Link></li>)}
        </ul>
        <p className="mt-4 text-sm"><Link href="/editorial-standards" className="underline">How we write and check our content</Link></p>
      </aside>
      <p className="mt-10 border-t border-[#e5e8ee] pt-6 text-sm">
        <Link href="/blog" className="font-semibold text-[#0f3d32] underline-offset-4 hover:underline">
          &larr; Back to Blog &amp; Insights
        </Link>
      </p>
    </SitePage>
  );
}
