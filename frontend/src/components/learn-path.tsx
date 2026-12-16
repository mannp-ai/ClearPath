'use client';

import Link from 'next/link';
import { Progress, useLearned } from '@/components/learn-progress';

export type PathLesson = { slug: string; title: string; minutes: number; stage: number };

// One way through the lessons: a single next step, then the five stages in order.
export function LearnPath({ lessons, stages }: { lessons: PathLesson[]; stages: { title: string; intro: string }[] }) {
  const done = useLearned();
  const groups = [...stages, { title: 'More lessons', intro: 'Extra reading that fits any stage.' }]
    .map((s, i) => ({ ...s, n: i + 1, items: lessons.filter((l) => (i < stages.length ? l.stage === i + 1 : !(l.stage >= 1 && l.stage <= stages.length))) }))
    .filter((g) => g.items.length > 0);
  const next = groups.flatMap((g) => g.items).find((l) => !done.has(l.slug));
  const current = groups.find((g) => g.items.some((l) => l === next));
  const started = lessons.some((l) => done.has(l.slug));

  return (
    <div className="space-y-10">
      <section aria-labelledby="next" className="rounded-2xl bg-[#0f3d32] p-6 text-white sm:p-8">
        <h2 id="next" className="text-sm font-semibold text-[#d8f2a7]">{!next ? 'All lessons done' : started ? 'Continue where you left off' : 'Start here'}</h2>
        {next && current && (
          <>
            <p className="font-head mt-2 text-2xl font-semibold sm:text-3xl">{next.title}</p>
            <p className="mt-2 text-sm text-[#d5e2dc]">{current.title} · {next.minutes} min read</p>
            <Link href={`/learn/${next.slug}`} className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-[#d8f2a7] px-5 font-semibold text-[#0a2e25]">{started ? 'Continue' : 'Read the first lesson'}</Link>
          </>
        )}
      </section>

      <section aria-labelledby="path">
        <h2 id="path" className="font-head text-2xl font-semibold">Your path</h2>
        <p className="mt-1 text-[#4a5361]">Go in order, or open the stage you are at now.</p>
        <div className="mt-4"><Progress label="Your progress" slugs={lessons.map((l) => l.slug)} /></div>
        <ol className="mt-4 space-y-3">
          {groups.map((g) => {
            const count = g.items.filter((l) => done.has(l.slug)).length;
            const complete = count === g.items.length;
            return (
              <li key={g.title}>
                <details open={g === current} className="cp-card group">
                  <summary className="flex cursor-pointer list-none items-center gap-4 p-4 [&::-webkit-details-marker]:hidden">
                    <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full font-semibold ${complete ? 'bg-[#0f3d32] text-[#d8f2a7]' : 'bg-[#eef8dc] text-[#0a2e25]'}`}>{complete ? '✓' : g.n}</span>
                    <span className="min-w-0 flex-1"><span className="block font-semibold">{g.title}</span><span className="block text-sm text-[#4a5361]">{g.intro}</span></span>
                    <span className="shrink-0 text-sm text-[#55606e]">{count} of {g.items.length}</span>
                    <span aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <ul className="border-t border-[#eef0ec]">
                    {g.items.map((l) => (
                      <li key={l.slug}>
                        <Link href={`/learn/${l.slug}`} className="flex min-h-11 items-center gap-3 px-4 py-3 hover:bg-[#f7f9f2]">
                          <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full border text-xs ${done.has(l.slug) ? 'border-[#0f3d32] bg-[#0f3d32] text-[#d8f2a7]' : 'border-[#8a93a0]'}`}>{done.has(l.slug) ? '✓' : ''}</span>
                          <span className="flex-1">{l.title}{done.has(l.slug) && <span className="sr-only"> (completed)</span>}</span>
                          <span className="shrink-0 text-xs text-[#55606e]">{l.minutes} min</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
