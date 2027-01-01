import type { Metadata } from 'next';
import Link from 'next/link';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Careers | ClearPath', description: 'Open roles at ClearPath, a small team helping students in India understand and plan their education loan repayment.' };

const WORK = [
  ['Start from the student', 'We begin with the questions borrowers actually ask.'],
  ['Show the working', 'Every estimate says what it assumes, and we say when we do not know.'],
  ['Ship small', 'We release small improvements, test them and act on feedback.'],
];

export default async function CareersPage() {
  const jobs = await listContent('job');
  return (
    <SitePage title="Careers" intro="Work on making education loans easier to understand.">
      {jobs === null ? <Notice>{LOAD_FAILED}</Notice> : jobs.length === 0 ? (
        <>
          <p className="font-head max-w-2xl text-3xl font-semibold leading-snug text-[#0f3d32]">We are a small team helping students understand their loans. No role is open today.</p>
          <dl className="mt-8 border-t border-[#d5ded9]">
            {WORK.map(([title, text]) => (
              <div key={title} className="grid gap-2 border-b border-[#d5ded9] py-6 sm:grid-cols-2 sm:gap-10">
                <dt className="font-head text-xl font-semibold">{title}</dt>
                <dd className="text-[#4a5361]">{text}</dd>
              </div>
            ))}
          </dl>
          <section aria-labelledby="intro" className="mt-10 rounded-2xl bg-[#0f3d32] p-6 text-white sm:p-8">
            <h2 id="intro" className="font-head text-2xl font-semibold">Introduce yourself anyway</h2>
            <p className="mt-2 max-w-xl text-[#dbe7e2]">Tell us what you would like to work on and share a link to something you have made.</p>
            <Link href="/contact" className="mt-5 inline-flex rounded-lg bg-[#d8f2a7] px-4 py-2.5 font-semibold text-[#0a2e25]">Send us a message</Link>
          </section>
        </>
      ) : (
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
