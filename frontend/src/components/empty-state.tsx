import type { ReactNode } from 'react';

// For a section that has nothing in it yet: say what the section is for, why it is worth using, and how to start.
export function EmptyState({
  title,
  children,
  actions,
  id,
  className = '',
}: {
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={`cp-card p-6 sm:p-8 ${className}`}>
      <h2 id={id} className="font-editorial text-2xl">{title}</h2>
      <div className="mt-3 max-w-2xl space-y-3 text-[#2b3140]">{children}</div>
      {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
    </section>
  );
}
