'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { actions, notifications, type ActionItem } from '@/lib/modules';

// Overview summary of the next steps and notices. It reads the same saved data as the Next steps and Reminders pages.
// A failure here never blocks the dashboard, so it stays quiet when the data cannot be loaded.
export function NextStepsCard() {
  const [open, setOpen] = useState<ActionItem[] | null>(null);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([actions.list(), notifications.list()])
      .then(([a, n]) => {
        if (!active) return;
        setOpen(a.actions.filter((x) => x.status === 'open'));
        setUnread(n.unread);
      })
      .catch(() => active && setOpen(null));
    return () => { active = false; };
  }, []);

  if (open === null) return null;

  return (
    <section className="cp-card p-5 sm:p-6" aria-labelledby="overview-next-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="overview-next-h" className="font-head text-lg font-semibold">Next steps</h2>
        {unread > 0 && <Link href="/reminders" className="rounded-full bg-[#0f3d32] px-3 py-1 text-xs font-medium text-white">{unread} new {unread === 1 ? 'notice' : 'notices'}</Link>}
      </div>
      {open.length === 0 ? (
        <p className="mt-3 text-sm text-[#2b3140]">Nothing on your list yet. <Link href="/actions" className="font-medium underline">Get suggested steps</Link> based on your loans.</p>
      ) : (
        <>
          <ul className="mt-3 space-y-2 text-sm">
            {open.slice(0, 3).map((a) => (<li key={a._id} className="flex gap-2"><span aria-hidden="true">•</span><span>{a.title}</span></li>))}
          </ul>
          <Link href="/actions" className="mt-4 inline-flex min-h-6 text-sm font-medium underline">See all {open.length} {open.length === 1 ? 'step' : 'steps'}</Link>
        </>
      )}
    </section>
  );
}
