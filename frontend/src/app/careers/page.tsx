import type { Metadata } from 'next';
import Link from 'next/link';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Careers | ClearPath', description: 'Open roles at ClearPath.' };

export default async function CareersPage() {
  const jobs = await listContent('job');
  return (
    <SitePage title="Careers" intro="Open roles at ClearPath.">
      {jobs === null ? <Notice>{LOAD_FAILED}</Notice> : jobs.length === 0 ? <Notice>There are no open roles at the moment.</Notice> : (
        <ul className="space-y-4">
          {jobs.map((job) => (
            <li key={job._id} className="cp-card p-5">
              <h2 className="font-head text-xl font-semibold"><Link href={`/careers/${job.slug}`} className="underline-offset-4 hover:underline">{job.title}</Link></h2>
              <p className="mt-1 text-sm text-[#55606e]">{[job.location, job.employmentType].filter(Boolean).join(' · ')}</p>
              <p className="mt-2 text-sm">{job.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </SitePage>
  );
}
