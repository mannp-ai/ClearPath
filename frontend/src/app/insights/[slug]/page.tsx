import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return contentMetadata('post', (await params).slug, 'Learn', 'ClearPath updates');
}

export default async function PostPage({ params }: Props) {
  const post = await getContent('post', (await params).slug);
  if (post === undefined) notFound();
  return <CmsPage page={post} title="Learn">
    <p className="mt-10 text-sm"><Link href="/learn#updates" className="font-semibold underline">Back to the learning centre</Link></p>
  </CmsPage>;
}
