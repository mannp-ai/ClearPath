'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const SPOKES = Array.from({ length: 12 }, (_, i) => i);

export function LoaderCard({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="cp-card flex flex-col items-center gap-3 px-8 py-6 text-sm font-medium text-[#2b3140] shadow-lg">
      <svg viewBox="0 0 36 36" className="h-9 w-9 animate-spin" aria-hidden="true">
        {SPOKES.map((i) => (
          <line
            key={i}
            x1="18"
            y1="3.5"
            x2="18"
            y2="9.5"
            stroke="#0f3d32"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity={(i + 1) / 12}
            transform={`rotate(${i * 30} 18 18)`}
          />
        ))}
      </svg>
      <span>{label}</span>
    </div>
  );
}

// Centered screen loader shown immediately on internal link clicks until the target route commits.
export function RouteLoader() {
  const pathname = usePathname();
  const [loadingFrom, setLoadingFrom] = useState<string | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as Element | null)?.closest('a');
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      const nextPath = href.split(/[?#]/)[0] || '/';
      if (nextPath !== pathname) setLoadingFrom(pathname);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [pathname]);

  if (loadingFrom !== pathname) return null;

  return (
    <div role="status" aria-label="Loading page" className="fixed inset-0 z-50 flex items-center justify-center bg-[#fafbf9]/75 backdrop-blur-[2px]">
      <LoaderCard />
    </div>
  );
}
