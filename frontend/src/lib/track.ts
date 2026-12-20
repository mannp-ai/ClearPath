import { api } from '@/lib/api';

// Does nothing unless Google Analytics was allowed and loaded. Never pass personal data as a parameter.
export function track(event: string, params: Record<string, string | number> = {}) {
  if (typeof window !== 'undefined') (window as Window & { gtag?: (...args: unknown[]) => void }).gtag?.('event', event, params);
}

let sent = 0;
export function reportError(message: string) {
  // A broken page can throw in a loop; a few reports are enough.
  if (!message || sent >= 5) return;
  sent += 1;
  api.post('/api/v1/metrics/error', { message: message.slice(0, 500), path: location.pathname }).catch(() => {});
}
