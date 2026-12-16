import { notFound } from 'next/navigation';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return contentMetadata('post', (await params).slug, 'Insights', 'ClearPath insights');
}

export default async function PostPage({ params }: Props) {
  const post = await getContent('post', (await params).slug);
  if (post === undefined) notFound();
  return <CmsPage page={post} title="Insights" />;
}
