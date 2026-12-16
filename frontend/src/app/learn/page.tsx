import type { Metadata } from 'next';
import Link from 'next/link';
import { GuessCost, MythOrFact } from '@/components/engage';
import { LessonList } from '@/components/learn-list';
import { Progress } from '@/components/learn-progress';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';
import { MONEY_TOPICS, STAGES, TOPICS } from '@/lib/learn';

export const metadata: Metadata = { title: 'Learn about student loans and money | ClearPath', description: 'Free, plain-English lessons on student loans, repayment, budgeting and credit. No account needed.' };

const TIPS = ['Know the balance, rate and due date of every loan.', 'Borrow only what you need.', 'Call your servicer before you miss a payment, not after.', 'Keep a little money aside for surprises.'];

export default async function LearnPage({ searchParams }: { searchParams: Promise<{ q?: string; topic?: string }> }) {
  const { q = '', topic = '' } = await searchParams;
  const [all, posts] = await Promise.all([listContent('lesson'), listContent('post')]);
  const lessons = all ?? [];
  const categories = [...new Set([...TOPICS, ...lessons.map((l) => l.category)])].filter((c) => lessons.some((l) => l.category === c));
  const needle = q.trim().toLowerCase();
  const found = lessons.filter((l) => (!topic || l.category === topic) && (!needle || `${l.title} ${l.summary} ${l.body}`.toLowerCase().includes(needle)));
  const start = lessons.find((l) => l.stage === 1);

  return (
    <SitePage title="Understand your money. Make better decisions." intro="Free lessons on student loans and everyday money, written for someone meeting these ideas for the first time.">
      <div className="flex flex-wrap gap-3">
        <Link href={start ? `/learn/${start.slug}` : '/learn/roadmap'} className="cp-btn-primary">Start learning</Link>
        <Link href="/learn/roadmap" className="cp-btn-secondary">See the five-stage journey</Link>
      </div>
      {all === null && <div className="mt-8"><Notice>{LOAD_FAILED}</Notice></div>}
      {all?.length === 0 && <div className="mt-8"><Notice>Our lessons are being reviewed and will appear here soon.</Notice></div>}
      {lessons.length > 0 && (
        <div className="mt-10 space-y-12">
          <Progress label="Your progress" slugs={lessons.map((l) => l.slug)} />

          <section aria-labelledby="find">
            <h2 id="find" className="font-head text-2xl font-semibold">Find a lesson</h2>
            <form action="/learn" className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-48 flex-1 text-sm font-medium">Search<input type="search" name="q" defaultValue={q} className="cp-input mt-1 w-full" /></label>
              <label className="text-sm font-medium">Topic<select name="topic" defaultValue={topic} className="cp-input mt-1 block"><option value="">All topics</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
              <button type="submit" className="cp-btn-primary">Search</button>
            </form>
            {(needle || topic) && (
              <div className="mt-4 space-y-3">
                <p role="status" className="text-sm">{found.length} lesson{found.length === 1 ? '' : 's'} found. <Link href="/learn" className="underline">Clear</Link></p>
                {found.length > 0 && <LessonList lessons={found} />}
              </div>
            )}
          </section>

          <section aria-labelledby="journey">
            <h2 id="journey" className="font-head text-2xl font-semibold">Your guided journey</h2>
            <ol className="mt-4 grid gap-3 sm:grid-cols-5">
              {STAGES.map((s, i) => <li key={s.title}><Link href={`/learn/roadmap#stage-${i + 1}`} className="cp-card block h-full p-4"><span className="text-xs font-semibold text-[#55606e]">Stage {i + 1}</span><span className="mt-1 block font-semibold">{s.title}</span></Link></li>)}
            </ol>
          </section>

          <section aria-labelledby="popular">
            <h2 id="popular" className="font-head mb-4 text-2xl font-semibold">Good first guides</h2>
            <LessonList lessons={lessons.filter((l) => l.stage === 1).slice(0, 4)} />
          </section>

          {([['Student loans', categories.filter((c) => !MONEY_TOPICS.includes(c))], ['Money skills library', categories.filter((c) => MONEY_TOPICS.includes(c))]] as const).map(([heading, group]) => group.length > 0 && (
            <section key={heading} aria-label={heading}>
              <h2 className="font-head text-2xl font-semibold">{heading}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {group.map((c) => <li key={c}><Link href={`/learn?topic=${encodeURIComponent(c)}#find`} className="cp-card flex min-h-11 items-center justify-between gap-3 p-4"><span className="font-semibold">{c}</span><span className="text-sm text-[#55606e]">{lessons.filter((l) => l.category === c).length}</span></Link></li>)}
              </ul>
            </section>
          ))}
        </div>
      )}
      <section id="updates" aria-labelledby="updates-title" className="mt-12 scroll-mt-20">
        <h2 id="updates-title" className="font-head text-2xl font-semibold">Guides and updates</h2>
        {(posts?.length ?? 0) === 0 ? <p className="mt-2 text-sm text-[#4a5361]">Timely guides and rule changes will appear here.</p> : (
          <ul className="cp-card mt-4 divide-y divide-[#eef0ec]">{posts!.map((p) => <li key={p.slug} className="p-4"><Link href={`/insights/${p.slug}`} className="min-h-6 font-semibold underline-offset-4 hover:underline">{p.title}</Link><p className="mt-1 text-sm text-[#4a5361]">{p.summary}</p>{p.category && <p className="mt-1 text-xs text-[#55606e]">{p.category}</p>}</li>)}</ul>
        )}
      </section>
      <div className="mt-12 space-y-12"><GuessCost /><MythOrFact /></div>
      <section aria-labelledby="tips" className="mt-12">
        <h2 id="tips" className="font-head text-2xl font-semibold">Practical tips</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="mt-6 text-sm">Ready to use your own figures? <Link href="/register" className="font-semibold underline">Create a free account</Link> to add your loans and compare repayment options.</p>
        <p className="mt-3 text-xs text-[#55606e]">These lessons are general education, not financial, tax or legal advice. Figures in examples are illustrations, not promises.</p>
      </section>
    </SitePage>
  );
}
