import type { Metadata } from 'next';
import Link from 'next/link';
import { GuessCost, MythOrFact } from '@/components/engage';
import { LessonList } from '@/components/learn-list';
import { LearnPath } from '@/components/learn-path';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';
import { readingMinutes, STAGES, TOPICS } from '@/lib/learn';

export const metadata: Metadata = { title: 'Learn about student loans and money | ClearPath', description: 'Free, plain-English lessons on student loans, repayment, budgeting and credit. No account needed.' };

const TIPS = ['Know the balance, rate and due date of every loan.', 'Borrow only what you need.', 'Call your servicer before you miss a payment, not after.', 'Keep a little money aside for surprises.'];

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ q?: string; topic?: string }> }) {
  const { q = '', topic = '' } = await searchParams;
  const [all, posts] = await Promise.all([listContent('lesson'), listContent('post')]);
  const lessons = all ?? [];
  const categories = [...new Set([...TOPICS, ...lessons.map((l) => l.category)])].filter((c) => lessons.some((l) => l.category === c));
  const needle = q.trim().toLowerCase();
  const found = lessons.filter((l) => (!topic || l.category === topic) && (!needle || `${l.title} ${l.summary} ${l.body}`.toLowerCase().includes(needle)));
  return (
    <SitePage title="Understand your money. Make better decisions." intro="Free lessons on student loans and everyday money, written for someone meeting these ideas for the first time.">
      {all === null && <Notice>{LOAD_FAILED}</Notice>}
      {all?.length === 0 && <Notice>Our lessons are being reviewed and will appear here soon.</Notice>}
      {lessons.length > 0 && (
        <div className="space-y-10">
          {(needle || topic) ? (
            <section aria-label="Search results" className="space-y-3">
              <p role="status" className="text-sm">{found.length} lesson{found.length === 1 ? '' : 's'} found. <Link href="/learn" className="underline">Back to your path</Link></p>
              {found.length > 0 && <LessonList lessons={found} />}
            </section>
          ) : (
            <LearnPath stages={STAGES} lessons={lessons.map((l) => ({ slug: l.slug, title: l.title, minutes: readingMinutes(l), stage: l.stage ?? 0 }))} />
          )}

          <section id="find" aria-labelledby="find-title" className="scroll-mt-20">
            <h2 id="find-title" className="font-head text-xl font-semibold">Looking for something specific?</h2>
            <form action="/learn" className="mt-3 flex flex-wrap items-end gap-3">
              <label className="min-w-48 flex-1 text-sm font-medium">Search<input type="search" name="q" defaultValue={q} className="cp-input mt-1 w-full" /></label>
              <label className="text-sm font-medium">Topic<select name="topic" defaultValue={topic} className="cp-input mt-1 block"><option value="">All topics</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
              <button type="submit" className="cp-btn-secondary">Search</button>
            </form>
          </section>
        </div>
      )}
      {(posts?.length ?? 0) > 0 && (
        <section id="updates" aria-labelledby="updates-title" className="mt-12 scroll-mt-20">
          <h2 id="updates-title" className="font-head text-2xl font-semibold">Guides and updates</h2>
          <ul className="cp-card mt-4 divide-y divide-[#eef0ec]">{posts!.map((p) => <li key={p.slug} className="p-4"><Link href={`/insights/${p.slug}`} className="min-h-6 font-semibold underline-offset-4 hover:underline">{p.title}</Link><p className="mt-1 text-sm text-[#4a5361]">{p.summary}</p>{p.category && <p className="mt-1 text-xs text-[#55606e]">{p.category}</p>}</li>)}</ul>
        </section>
      )}
      <details className="cp-card mt-12">
        <summary className="cursor-pointer p-4 font-semibold">Test yourself and quick tips</summary>
        <div className="space-y-10 border-t border-[#eef0ec] p-4">
          <GuessCost />
          <MythOrFact />
          <section aria-labelledby="tips">
            <h2 id="tips" className="font-head text-xl font-semibold">Practical tips</h2>
            <ul className="mt-3 list-disc space-y-1 pl-6">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
          </section>
        </div>
      </details>
      <p className="mt-8 text-sm">Ready to use your own figures? <Link href="/register" className="font-semibold underline">Create a free account</Link> to add your loans and compare repayment options.</p>
      <p className="mt-3 text-xs text-[#55606e]">These lessons are general education, not financial, tax or legal advice. Figures in examples are illustrations, not promises.</p>
    </SitePage>
  );
}
