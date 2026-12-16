import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DoneButton } from '@/components/learn-progress';
import { LearnTool } from '@/components/learn-tools';
import { LOAD_FAILED, Notice, Picture, RichText, SitePage } from '@/components/site';
import { contentMetadata, getContent, listContent } from '@/lib/cms';
import { lines, parseSources, readingMinutes, STAGES, TOPIC_LINKS } from '@/lib/learn';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return contentMetadata('lesson', (await params).slug, 'Learn', 'A free ClearPath lesson.');
}

export default async function LessonPage({ params }: Props) {
  const lesson = await getContent('lesson', (await params).slug);
  if (lesson === undefined) notFound();
  if (lesson === null) return <SitePage title="Learn"><Notice>{LOAD_FAILED}</Notice></SitePage>;
  const all = (await listContent('lesson')) ?? [];
  const next = all[all.findIndex((l) => l.slug === lesson.slug) + 1];
  const wanted = lesson.related.split(',').map((s) => s.trim());
  const related = all.filter((l) => wanted.includes(l.slug));
  const tools = TOPIC_LINKS[lesson.category] ?? [];
  const h2 = 'font-head mb-3 text-2xl font-semibold';

  return (
    <SitePage title={lesson.title} intro={lesson.summary}>
      <article className="max-w-2xl space-y-10">
        <p className="text-sm text-[#55606e]">
          <Link href="/learn" className="underline">Learn</Link> · <Link href={`/learn?topic=${encodeURIComponent(lesson.category)}#find`} className="underline">{lesson.category}</Link>
          {lesson.stage > 0 && <> · <Link href={`/learn/roadmap#stage-${lesson.stage}`} className="underline">{STAGES[lesson.stage - 1].title}</Link></>} · {readingMinutes(lesson)} min read
        </p>
        <Picture item={lesson} className="w-full rounded-xl" />
        <RichText source={lesson.body} />
        {lesson.tool && <LearnTool id={lesson.tool} />}
        {lesson.takeaways && <section className="rounded-xl bg-[#eef8dc] p-5"><h2 className={h2}>Key takeaways</h2><ul className="list-disc space-y-1 pl-6">{lines(lesson.takeaways).map((t) => <li key={t}>{t}</li>)}</ul></section>}
        <DoneButton slug={lesson.slug} />
        {(related.length > 0 || next) && (
          <section><h2 className={h2}>Related topics and next steps</h2>
            <ul className="space-y-2">{related.map((l) => <li key={l.slug}><Link href={`/learn/${l.slug}`} className="underline">{l.title}</Link></li>)}</ul>
            {next && <Link href={`/learn/${next.slug}`} className="cp-btn-primary mt-4 inline-flex">Next lesson: {next.title}</Link>}
          </section>
        )}
        {tools.length > 0 && <section><h2 className={h2}>Try it with your own loans</h2><p className="mb-3 text-sm">These ClearPath tools are free and need an account.</p><div className="flex flex-wrap gap-2">{tools.map(([href, label]) => <Link key={href} href={href} className="cp-btn-secondary">{label}</Link>)}</div></section>}
        <footer className="border-t border-[#e5e8ee] pt-5 text-sm">
          <h2 className="font-semibold">Sources</h2>
          <ul className="mt-2 space-y-1">{parseSources(lesson.sources).map((s) => <li key={s.label}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.label}</a> : s.label}</li>)}</ul>
          <p className="mt-3 text-[#55606e]">Last reviewed {lesson.reviewedAt || 'not yet'}. General education, not personal financial, tax or legal advice. Rules change: confirm with the official source or your servicer.</p>
        </footer>
      </article>
    </SitePage>
  );
}
