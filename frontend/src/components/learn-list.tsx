import Link from 'next/link';
import { DoneMark } from '@/components/learn-progress';
import type { Content } from '@/lib/cms';
import { readingMinutes } from '@/lib/learn';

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
