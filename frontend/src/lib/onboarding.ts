'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

// What the getting-started checklist remembers about this browser. The checklist's loan and scenario steps come
// from the account's real data; only "reviewed the overview", "saw the strategy comparison" and the person's
// hide/minimise choice live here, so they do not follow the account to another device.
export type OnboardingState = { overview?: boolean; compared?: boolean; dismissed?: boolean; minimised?: boolean };

const EVENT = 'clearpath:onboarding';
const storageKey = (userId: string) => `clearpath:getting-started:${userId}`;

const read = (userId: string): string => {
  try {
    return window.localStorage.getItem(storageKey(userId)) ?? '';
  } catch {
    return '';
  }
};

const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(EVENT, notify);
  };
};

export function useOnboarding(userId?: string) {
  const raw = useSyncExternalStore(
    subscribe,
    () => (userId ? read(userId) : ''),
    () => '',
  );
  const state = useMemo<OnboardingState>(() => {
    try {
      return raw ? (JSON.parse(raw) as OnboardingState) : {};
    } catch {
      return {};
    }
  }, [raw]);

  const update = useCallback(
    (patch: OnboardingState) => {
      if (!userId) return;
      let current: OnboardingState = {};
      try {
        current = JSON.parse(read(userId) || '{}');
      } catch {
        /* start fresh */
      }
      const next = { ...current, ...patch };
      if (JSON.stringify(next) === JSON.stringify(current)) return;
      try {
        window.localStorage.setItem(storageKey(userId), JSON.stringify(next));
      } catch {
        return; // storage blocked: the checklist simply keeps asking
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [userId],
  );

  return { state, update, ready: Boolean(userId) };
}
