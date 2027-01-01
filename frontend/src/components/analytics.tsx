'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/api';
import { reportError, track } from '@/lib/track';

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
// Emailed links carry a token and staff pages are not traffic: neither is counted or sent to Google.
const PRIVATE = ['/admin', '/verify-email', '/reset-password'];

type GaWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

// Storage can be blocked by the browser; counting must never break the page.
const read = (store: () => Storage, key: string) => { try { return store().getItem(key); } catch { return null; } };
const write = (store: () => Storage, key: string, value: string) => { try { store().setItem(key, value); } catch {} };

function sourceName(): string | null {
  const tagged = new URLSearchParams(location.search).get('utm_source');
  if (tagged) return tagged.toLowerCase().slice(0, 60);
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    return host && host !== location.hostname.replace(/^www\./, '') ? host : null;
  } catch {
    return null;
  }
}

function loadGa(id: string) {
  const w = window as GaWindow;
  (w as unknown as Record<string, unknown>)[`ga-disable-${id}`] = false;
  if (w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  // gtag.js reads the arguments object itself, not an array.
  // eslint-disable-next-line prefer-rest-params
  w.gtag = function gtag() { w.dataLayer!.push(arguments); };
  w.gtag('js', new Date());
  w.gtag('config', id, { send_page_view: false, page_location: location.origin + location.pathname });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);
}

/** Counts page views without cookies, reports browser errors and, only if allowed, loads Google Analytics. */
export function Analytics() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<string | null>('unknown');

  useEffect(() => { queueMicrotask(() => setChoice(read(() => localStorage, 'cp-analytics'))); }, []);

  useEffect(() => {
    const onError = (event: ErrorEvent) => reportError(event.message);
    const onRejection = (event: PromiseRejectionEvent) => {
      // Failed API calls are already recorded by the server.
      const reason = event.reason as { name?: string; message?: string } | undefined;
      if (reason?.name !== 'AxiosError') reportError(String(reason?.message ?? reason));
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => { window.removeEventListener('error', onError); window.removeEventListener('unhandledrejection', onRejection); };
  }, []);

  useEffect(() => {
    if (PRIVATE.some((p) => pathname.startsWith(p))) return;
    // A browser that has opened the admin area belongs to the team, so it is not counted.
    if (read(() => localStorage, 'cp-staff')) return;
    const first = !read(() => sessionStorage, 'cp-visit');
    const source = first ? sourceName() : null;
    write(() => sessionStorage, 'cp-visit', '1');
    // Remembered so a later signup can be traced to where the person first came from.
    if (source && !document.cookie.includes('cp_src=')) document.cookie = `cp_src=${encodeURIComponent(source)}; path=/; max-age=2592000; SameSite=Lax`;
    api.post('/api/v1/metrics/view', { path: pathname, first, source }).catch(() => {});
    if (!first) return;
    // How long the first page took to load, sent once it has.
    const report = () => setTimeout(() => {
      const speed = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.loadEventEnd;
      if (speed) api.post('/api/v1/metrics/view', { speed }).catch(() => {});
    });
    if (document.readyState === 'complete') report(); else window.addEventListener('load', report, { once: true });
  }, [pathname]);

  useEffect(() => {
    if (!GA_ID || choice !== 'yes' || PRIVATE.some((p) => pathname.startsWith(p))) return;
    loadGa(GA_ID);
    (window as GaWindow).gtag?.('set', { page_location: location.origin + pathname });
    track('page_view');
  }, [pathname, choice]);

  const decide = (value: 'yes' | 'no') => {
    write(() => localStorage, 'cp-analytics', value);
    if (value === 'no') (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = true;
    setChoice(value);
  };

  // Shown until answered, and always on the privacy page so the answer can be changed.
  if (!GA_ID || choice === 'unknown' || (choice !== null && pathname !== '/privacy')) return null;
  return (
    <section aria-label="Analytics choice" className="fixed inset-x-2 bottom-2 z-50 mx-auto flex max-w-xl flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[#d5ded9] bg-white px-3 py-2 text-sm text-[#0b0f1a] shadow-lg">
      <p className="min-w-40 flex-1">Allow Google Analytics cookies?{choice && ` You chose: ${choice === 'yes' ? 'allow' : 'no thanks'}.`} <a href="/privacy" className="font-medium underline">Privacy</a></p>
      <div className="flex gap-2">
        <button type="button" className="cp-btn-secondary" onClick={() => decide('yes')}>Allow</button>
        <button type="button" className="cp-btn-secondary" onClick={() => decide('no')}>No thanks</button>
      </div>
    </section>
  );
}
