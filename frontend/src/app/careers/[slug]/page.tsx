import { notFound } from 'next/navigation';
import { ApplyForm } from '@/components/forms';
import { CmsPage } from '@/components/site';
import { contentMetadata, getContent } from '@/lib/cms';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return contentMetadata('job', (await params).slug, 'Careers', 'Open roles at ClearPath.');
}

export default async function JobPage({ params }: Props) {
  const job = await getContent('job', (await params).slug);
  if (job === undefined) notFound();
  return (
    <CmsPage page={job} title="Careers" intro={job ? [job.location, job.employmentType].filter(Boolean).join(' · ') : ''}>
      {job && <section className="mt-12"><h2 className="font-head mb-4 text-2xl font-semibold">Apply for this role</h2><ApplyForm jobSlug={job.slug} /></section>}
    </CmsPage>
  );
}
