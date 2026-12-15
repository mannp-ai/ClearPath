import Link from 'next/link';
import type { ReactNode } from 'react';

export function ProBadge({ className = '' }: { className?: string }) {
  return <span className={`inline-flex items-center rounded-full bg-[#d8f2a7] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0b0f1a] ${className}`}>Pro</span>;
}

export function PlanCheckFailed({ retry }: { retry: () => void }) {
  return (
    <p role="status" className="text-sm text-[#55606e]">We could not check your plan just now. <button type="button" onClick={retry} className="font-medium underline">Try again</button></p>
  );
}

// Shown where a Pro feature would be. Says what it does and where to read more; no countdowns, no pressure.
export function ProLock({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="cp-card flex flex-col gap-3 border-dashed p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="min-w-0">
        <h2 id={id} className="font-head text-base font-semibold">{title} <ProBadge className="ml-1 align-middle" /></h2>
        <div className="mt-1 max-w-xl text-sm text-[#2b3140]">{children}</div>
      </div>
      <Link href="/pricing" className="cp-btn-secondary shrink-0">See what Pro includes</Link>
    </section>
  );
}
