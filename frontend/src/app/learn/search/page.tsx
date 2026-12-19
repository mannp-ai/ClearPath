import type { Metadata } from 'next';
import Link from 'next/link';
import { LessonList, LessonSearch } from '@/components/learn-list';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';

export const metadata: Metadata = { title: 'Search lessons | ClearPath', robots: { index: false } };

export default async function LearnSearchPage({ searchParams }: { searchParams: Promise<{ q?: string; topic?: string }> }) {
  const { q = '', topic = '' } = await searchParams;
  const all = await listContent('lesson');
  const needle = q.trim().toLowerCase();
  const found = (all ?? []).filter((l) => (!topic || l.category === topic) && (!needle || `${l.title} ${l.summary} ${l.body}`.toLowerCase().includes(needle)));
  return (
    <SitePage title="Search lessons">
      {all === null && <Notice>{LOAD_FAILED}</Notice>}
      {all !== null && (
        <div className="space-y-10">
          <section aria-label="Search results" className="space-y-3">
            <p role="status" className="text-sm">{found.length} lesson{found.length === 1 ? '' : 's'} found. <Link href="/learn" className="underline">Back to your path</Link></p>
            {found.length > 0 && <LessonList lessons={found} />}
          </section>
          <LessonSearch lessons={all} q={q} topic={topic} />
        </div>
      )}
    </SitePage>
  );
}
