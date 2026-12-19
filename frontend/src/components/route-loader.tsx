'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

// Thin top progress bar shown immediately on internal link clicks until the target route commits.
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
    <div role="progressbar" aria-label="Loading page" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-[#0f3d32]">
      <div className="h-full w-2/3 animate-pulse bg-[#d8f2a7]" />
    </div>
  );
}
