import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/json-ld';
import { Picture, RichText, SitePage } from '@/components/site';
import { STARTER_POSTS } from '@/lib/blog';
import { contentMetadata, getContent } from '@/lib/cms';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const starter = STARTER_POSTS.find((p) => p.slug === slug);
  if (starter) {
    return { title: `${starter.title} | ClearPath`, description: starter.summary };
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
  const meta = [post.category, post.authorName, published].filter(Boolean).join(' · ');

  return (
    <SitePage title={post.title} intro={post.summary}>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.summary, datePublished: 'publishedAt' in post ? post.publishedAt : undefined, author: { '@type': 'Organization', name: 'ClearPath' } }} />
      {meta && <p className="mb-6 text-sm font-medium text-[#0f3d32]">{meta}</p>}
      {'image' in post && post.image && <Picture item={{ image: post.image, title: post.title }} className="mb-8 w-full rounded-xl" />}
      <RichText source={post.body} />
      <p className="mt-10 border-t border-[#e5e8ee] pt-6 text-sm">
        <Link href="/blog" className="font-semibold text-[#0f3d32] underline-offset-4 hover:underline">
          &larr; Back to Blog &amp; Insights
        </Link>
      </p>
    </SitePage>
  );
}
