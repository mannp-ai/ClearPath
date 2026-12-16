'use client';

import { useSyncExternalStore } from 'react';

// Progress stays in this browser, so nobody needs an account to learn.
const KEY = 'clearpath-learned';
const subscribe = (notify: () => void) => { window.addEventListener('storage', notify); window.addEventListener(KEY, notify); return () => { window.removeEventListener('storage', notify); window.removeEventListener(KEY, notify); }; };
const read = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
function useLearned() {
  return new Set(useSyncExternalStore(subscribe, read, () => '').split(',').filter(Boolean));
}

export function DoneButton({ slug }: { slug: string }) {
  const done = useLearned();
  const toggle = () => {
    if (done.has(slug)) done.delete(slug); else done.add(slug);
    try { localStorage.setItem(KEY, [...done].join(',')); } catch {}
    window.dispatchEvent(new Event(KEY));
  };
  return (
    <div>
      <button type="button" aria-pressed={done.has(slug)} onClick={toggle} className={done.has(slug) ? 'cp-btn-secondary' : 'cp-btn-primary'}>{done.has(slug) ? '✓ Completed (undo)' : 'Mark as completed'}</button>
      <p className="mt-2 text-xs text-[#55606e]">Progress is saved in this browser only. No account is needed.</p>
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
      <progress className="mt-1 block h-2 w-full accent-[#0f3d32]" max={slugs.length || 1} value={count} />
    </label>
  );
}
