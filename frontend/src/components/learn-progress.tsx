'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';

// Progress stays in this browser, so nobody needs an account to learn.
const KEY = 'clearpath-learned';
const subscribe = (notify: () => void) => { window.addEventListener('storage', notify); window.addEventListener(KEY, notify); return () => { window.removeEventListener('storage', notify); window.removeEventListener(KEY, notify); }; };
const read = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export function useLearned() {
  return new Set(useSyncExternalStore(subscribe, read, () => '').split(',').filter(Boolean));
}

const save = (done: Set<string>) => {
  try { localStorage.setItem(KEY, [...done].join(',')); } catch {}
  window.dispatchEvent(new Event(KEY));
};

// The one way forward from a lesson: it records the lesson as done and moves on.
export function NextButton({ slug, next }: { slug: string; next?: { href: string; title: string } }) {
  const done = useLearned();
  return (
    <div>
      <Link href={next?.href ?? '/learn'} onClick={() => save(done.add(slug))} className="cp-btn-primary inline-flex min-h-11 items-center">{next ? `Done. Next: ${next.title}` : 'Done. Back to your path'}</Link>
      <p className="mt-2 text-xs text-[#55606e]">
        Progress is saved in this browser only.
        {done.has(slug) && <> You have completed this lesson. <button type="button" onClick={() => { done.delete(slug); save(done); }} className="min-h-6 underline">Undo</button></>}
      </p>
    </div>
  );
}

export function DoneMark({ slug }: { slug: string }) {
  return useLearned().has(slug) ? <span className="rounded-full bg-[#eef8dc] px-2 py-0.5 text-xs font-semibold text-[#0a2e25]">✓ Done</span> : null;
}

export function Progress({ slugs, label }: { slugs: string[]; label: string }) {
  const done = useLearned();
  const count = slugs.filter((s) => done.has(s)).length;
  return (
    <label className="block text-sm text-[#2b3140]">{label}: {count} of {slugs.length} lessons completed
      <progress className="cp-progress mt-1" max={slugs.length || 1} value={count} />
    </label>
  );
}
