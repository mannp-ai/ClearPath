'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { fetchCurrentUser, updatePreferences, type Preferences, type SessionUser } from './api';
import { allCurrencies, countryFromLocale, defaultCurrencyForCountry, DEFAULT_CURRENCY, inIndia, localeFor } from './currency';

type Ctx = {
  currency: string;
  country?: string;
  locale: string;
  ready: boolean;
  userId?: string;
  user?: SessionUser;
  clearUser: () => void;
  refreshUser: () => Promise<void>;
  save: (p: Preferences) => Promise<void>;
};

const PreferencesContext = createContext<Ctx>({
  currency: DEFAULT_CURRENCY,
  locale: 'en-US',
  ready: false,
  clearUser: () => {},
  refreshUser: async () => {},
  save: async () => {},
});

export const usePreferences = () => useContext(PreferencesContext);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>({});
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<SessionUser>();
  const userId = user?._id;
  const hydrated = useHydrated(); // navigator.language must not affect the first (server-matching) render

  const applySession = useCallback(async (current: SessionUser) => {
    setUser(current);
    if (current.preferences?.currency) {
      setPrefs(current.preferences);
      return;
    }
    // Initial setup only: derive from the browser locale once, then persist so it is never silently overwritten.
    const country = inIndia() ? 'IN' : countryFromLocale(navigator.language);
    const initial = { ...(country ? { country } : {}), currency: defaultCurrencyForCountry(country) };
    setPrefs(initial);
    try {
      await updatePreferences(initial);
    } catch {
      /* retried on next load */
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCurrentUser()
      .then((current) => (active ? applySession(current) : undefined))
      .catch(() => {
        if (active) setUser(undefined);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [applySession]);

  const clearUser = useCallback(() => setUser(undefined), []);
  const refreshUser = useCallback(async () => {
    try {
      await applySession(await fetchCurrentUser());
    } catch {
      setUser(undefined);
    } finally {
      setReady(true);
    }
  }, [applySession]);

  const save = useCallback(async (p: Preferences) => {
    const user = await updatePreferences(p);
    setPrefs(user.preferences ?? p);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      currency: prefs.currency ?? DEFAULT_CURRENCY,
      country: prefs.country,
      locale: localeFor(prefs.country, hydrated ? navigator.language : 'en-US'),
      ready,
      userId,
      user,
      clearUser,
      refreshUser,
      save,
    }),
    [prefs, ready, userId, user, clearUser, refreshUser, save, hydrated],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

const noopSubscribe = () => () => {};

export const useHydrated = () => useSyncExternalStore(noopSubscribe, () => true, () => false);

// The ICU currency list differs between server and browser, so list every currency only after hydration.
export function useCurrencyOptions(selected: string): Array<{ code: string; name: string }> {
  const hydrated = useHydrated();
  return useMemo(() => {
    if (!hydrated) return [{ code: selected, name: selected }];
    const names = new Intl.DisplayNames(['en'], { type: 'currency' });
    const codes = allCurrencies();
    return (codes.includes(selected) ? codes : [selected, ...codes]).map((code) => ({ code, name: names.of(code) ?? code }));
  }, [hydrated, selected]);
}
