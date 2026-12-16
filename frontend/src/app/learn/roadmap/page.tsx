import type { Metadata } from 'next';
import { LessonList } from '@/components/learn-list';
import { Progress } from '@/components/learn-progress';
import { LOAD_FAILED, Notice, SitePage } from '@/components/site';
import { listContent } from '@/lib/cms';
import { readingMinutes, STAGES } from '@/lib/learn';

export const metadata: Metadata = { title: 'Your student money journey | ClearPath', description: 'Five stages from before college to financial independence, with short lessons for each.' };

export default async function RoadmapPage() {
  const all = await listContent('lesson');
  return (
    <SitePage title="Your student money journey" intro="Five stages, in order. Start where you are now.">
      {all === null && <Notice>{LOAD_FAILED}</Notice>}
      <nav aria-label="Stages" className="mb-8 flex flex-wrap gap-2">{STAGES.map((s, i) => <a key={s.title} href={`#stage-${i + 1}`} className="cp-btn-secondary">{i + 1}. {s.title}</a>)}</nav>
      <ol className="space-y-12">
        {STAGES.map((stage, i) => {
          const lessons = (all ?? []).filter((l) => l.stage === i + 1);
          return (
            <li key={stage.title} id={`stage-${i + 1}`} className="scroll-mt-20 border-l-4 border-[#d8f2a7] pl-5">
              <h2 className="font-head text-2xl font-semibold">Stage {i + 1}: {stage.title}</h2>
              <p className="mt-1 text-[#4a5361]">{stage.intro}</p>
              {lessons.length === 0 ? <div className="mt-4"><Notice>Lessons for this stage are being reviewed.</Notice></div> : (
                <div className="mt-4 space-y-3">
                  <p className="text-sm text-[#55606e]">About {lessons.reduce((n, l) => n + readingMinutes(l), 0)} minutes of reading</p>
                  <Progress label={`Stage ${i + 1}`} slugs={lessons.map((l) => l.slug)} />
                  <LessonList lessons={lessons} />
                </div>
              )}
              <p className="mt-3 text-sm font-medium">Next step: {stage.next}</p>
            </li>
          );
        })}
      </ol>
    </SitePage>
  );
}
