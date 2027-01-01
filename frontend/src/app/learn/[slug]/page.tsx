import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { JsonLd } from '@/components/json-ld';
import { LessonCheck } from '@/components/lesson-check';
import { NextButton } from '@/components/learn-progress';
import { LearnTool } from '@/components/learn-tools';
import { LOAD_FAILED, Notice, Picture, SitePage } from '@/components/site';
import { contentMetadata, getContent, listContent } from '@/lib/cms';
import { lines, parseSources, readingMinutes, STAGES, TOPIC_LINKS } from '@/lib/learn';
import { QUESTIONS } from '@/lib/learnQuestions';
import { parseBlocks, type Block } from '@/lib/richtext';

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const meta = await contentMetadata('lesson', (await params).slug, 'Learn', 'A free ClearPath lesson.');
  // Lesson summaries are one short line; search results need a little more.
  return meta.description.length < 70 ? { ...meta, description: `${meta.description} A free, plain-English ClearPath lesson for students.` } : meta;
}

type Section = { title: string; blocks: Block[] };
const toSections = (body: string) => parseBlocks(body).reduce<Section[]>((all, block) => {
  if (block.kind === 'h') all.push({ title: block.text, blocks: [] });
  else (all[all.length - 1] ?? all[all.push({ title: '', blocks: [] }) - 1]).blocks.push(block);
  return all;
}, []);

const Blocks = ({ blocks }: { blocks: Block[] }) => blocks.map((b, i) =>
  b.kind === 'ul' ? <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((t) => <li key={t}>{t}</li>)}</ul>
  : b.kind === 'p' ? <p key={i}>{b.text}</p> : null);

// The headings the starter lessons use; anything an editor writes differently shows as a plain card.
const NAMES: Record<string, string> = { 'How does it work?': 'How it works', 'A simple example': 'Worked example', 'Common mistakes': 'Watch out for', 'Practical tips': 'Do this' };

function Card({ section, className = 'cp-card' }: { section: Section; className?: string }) {
  return (
    <section className={`${className} space-y-3 p-5 leading-relaxed sm:p-6`}>
      {section.title && <h2 className="font-head text-xl font-semibold">{NAMES[section.title] ?? section.title}</h2>}
      <Blocks blocks={section.blocks} />
    </section>
  );
}

export default async function LessonPage({ params }: Props) {
  const lesson = await getContent('lesson', (await params).slug);
  if (lesson === undefined) notFound();
  if (lesson === null) return <SitePage title="Learn"><Notice>{LOAD_FAILED}</Notice></SitePage>;
  const all = (await listContent('lesson')) ?? [];
  // Same order as the path on /learn: by stage, keeping the editor's order inside a stage.
  const ordered = [...all].sort((a, b) => (a.stage || 99) - (b.stage || 99));
  const next = ordered[ordered.findIndex((l) => l.slug === lesson.slug) + 1];
  const stage = lesson.stage > 0 ? STAGES[lesson.stage - 1] : undefined;
  const inStage = stage ? all.filter((l) => l.stage === lesson.stage) : [];
  const position = inStage.findIndex((l) => l.slug === lesson.slug) + 1;
  const wanted = lesson.related.split(',').map((s) => s.trim());
  const related = all.filter((l) => wanted.includes(l.slug) && l.slug !== next?.slug);
  const tools = TOPIC_LINKS[lesson.category] ?? [];
  const question = QUESTIONS[lesson.slug];

  const sections = toSections(lesson.body);
  const pick = (title: string) => sections.find((s) => s.title === title);
  const intro = [pick('What is it?'), pick('Why does it matter?')].filter((s) => s !== undefined);
  const pair = [pick('Common mistakes'), pick('Practical tips')].filter((s) => s !== undefined);
  const middle = sections.filter((s) => !intro.includes(s) && !pair.includes(s));

  return (
    <SitePage title={lesson.title} intro={lesson.summary}>
      <article className="max-w-2xl space-y-6">
        <Breadcrumbs trail={[['Home', '/'], ['Learn', '/learn'], [lesson.title, `/learn/${lesson.slug}`]]} />
        <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Article', headline: lesson.title, description: lesson.summary, dateModified: lesson.updatedAt, author: { '@type': 'Organization', name: 'ClearPath' }, mainEntityOfPage: `https://www.clearpath.cv/learn/${lesson.slug}` }} />
        <div>
          <p className="text-sm text-[#55606e]">
            <Link href="/learn" className="underline">Your path</Link>
            {stage && position > 0 && <> · {stage.title} · Lesson {position} of {inStage.length}</>} · {readingMinutes(lesson)} min read
          </p>
          {position > 0 && <div aria-hidden="true" className="mt-2 flex gap-1">{inStage.map((l, i) => <span key={l.slug} className={`h-1.5 flex-1 rounded-full ${i < position ? 'bg-[#0f3d32]' : 'bg-[#e3e8da]'}`} />)}</div>}
        </div>
        {/studentaid\.gov|consumerfinance\.gov|irs\.gov|collegescorecard/.test(lesson.sources) && <p className="rounded-xl bg-[#f3efe7] p-4 text-sm">This lesson uses US sources, so some rules and figures apply to US loans. For India, see <Link href="/blog/how-education-loans-work-in-india" className="font-semibold underline">how education loans work</Link>.</p>}
        <Picture item={lesson} className="w-full rounded-xl" />
        {intro.length > 0 && <div className="space-y-3 text-lg leading-relaxed">{intro.map((s) => <Blocks key={s.title} blocks={s.blocks} />)}</div>}
        {middle.map((s) => <Card key={s.title} section={s} className={s.title === 'A simple example' ? 'rounded-2xl bg-[#eef8dc]' : 'cp-card'} />)}
        {lesson.tool && <LearnTool id={lesson.tool} />}
        {pair.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{pair.map((s) => <Card key={s.title} section={s} />)}</div>}
        {lesson.takeaways && <section className="border-l-4 border-[#0f3d32] pl-4"><h2 className="font-head text-xl font-semibold">Remember</h2><ul className="mt-2 list-disc space-y-1 pl-5">{lines(lesson.takeaways).map((t) => <li key={t}>{t}</li>)}</ul></section>}
        {question && <LessonCheck key={lesson.slug} question={question} />}
        <NextButton slug={lesson.slug} next={next ? { href: `/learn/${next.slug}`, title: next.title } : undefined} />

        {(related.length > 0 || tools.length > 0) && (
          <section className="border-t border-[#e5e8ee] pt-5 text-sm">
            {related.length > 0 && <><h2 className="font-semibold">Related lessons</h2><ul className="mt-1">{related.map((l) => <li key={l.slug}><Link href={`/learn/${l.slug}`} className="inline-flex min-h-6 items-center underline">{l.title}</Link></li>)}</ul></>}
            {tools.length > 0 && <><h2 className="mt-4 font-semibold">Try it with your own loans (free account)</h2><div className="mt-2 flex flex-wrap gap-2">{tools.map(([href, label]) => <Link key={href} href={href} className="cp-btn-secondary">{label}</Link>)}</div></>}
          </section>
        )}
        <footer className="border-t border-[#e5e8ee] pt-5 text-sm">
          <h2 className="font-semibold">Sources</h2>
          <ul className="mt-2 space-y-1">{parseSources(lesson.sources).map((s) => <li key={s.label}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">{s.label}</a> : s.label}</li>)}</ul>
          <p className="mt-3"><Link href="/calculator" className="underline">Work out your own payment with the loan calculator</Link> · <Link href="/editorial-standards" className="underline">How we check our content</Link></p>
          <p className="mt-3 text-[#55606e]">Last reviewed {lesson.reviewedAt || 'not yet'}. General education, not personal financial, tax or legal advice. Rules change: confirm with the official source or your servicer.</p>
        </footer>
      </article>
    </SitePage>
  );
}
