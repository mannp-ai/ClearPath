import Link from 'next/link';
import { DoneMark } from '@/components/learn-progress';
import type { Content } from '@/lib/cms';
import { readingMinutes, TOPICS } from '@/lib/learn';

export function LessonList({ lessons }: { lessons: Content[] }) {
  return (
    <ol className="cp-card divide-y divide-[#eef0ec]">
      {lessons.map((l) => (
        <li key={l.slug} className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/learn/${l.slug}`} className="min-h-6 font-semibold underline-offset-4 hover:underline">{l.title}</Link>
            <DoneMark slug={l.slug} />
          </div>
          <p className="mt-1 text-sm text-[#4a5361]">{l.summary}</p>
          <p className="mt-1 text-xs text-[#55606e]">{l.category} · {readingMinutes(l)} min read</p>
        </li>
      ))}
    </ol>
  );
}

// A plain GET form, so search works without JavaScript and /learn itself can stay cached.
export function LessonSearch({ lessons, q = '', topic = '' }: { lessons: Content[]; q?: string; topic?: string }) {
  const categories = [...new Set([...TOPICS, ...lessons.map((l) => l.category)])].filter((c) => lessons.some((l) => l.category === c));
  return (
    <section id="find" aria-labelledby="find-title" className="scroll-mt-20">
      <h2 id="find-title" className="font-head text-xl font-semibold">Looking for something specific?</h2>
      <form action="/learn/search" className="mt-3 flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 text-sm font-medium">Search<input type="search" name="q" defaultValue={q} className="cp-input mt-1 w-full" /></label>
        <label className="text-sm font-medium">Topic<select name="topic" defaultValue={topic} className="cp-input mt-1 block"><option value="">All topics</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
        <button type="submit" className="cp-btn-secondary">Search</button>
      </form>
    </section>
  );
}
