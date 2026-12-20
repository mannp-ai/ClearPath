'use client';

import { useEffect } from 'react';
import { reportError } from '@/lib/track';

export default function ErrorPage({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => { reportError(`${error.name}: ${error.message}`); }, [error]);
  return (
    <main className="mx-auto w-full max-w-xl px-4 py-16 text-center">
      <h1 className="font-head text-2xl font-semibold">This page did not load</h1>
      <p className="mt-2 text-sm text-[#55606e]">We have recorded the problem. Try again, or come back in a few minutes.</p>
      <button type="button" className="cp-btn-primary mt-6" onClick={() => retry()}>Try again</button>
    </main>
  );
}
