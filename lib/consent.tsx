'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ConsentChoice = 'all' | 'essential';
/** Same key the banner has always used, so earlier choices are remembered. */
export const CONSENT_KEY = 'izzey_cookie_consent';

interface ConsentContextProps {
  /** null = not decided yet (or still reading storage). */
  consent: ConsentChoice | null;
  ready: boolean;
  bannerOpen: boolean;
  accept: () => void;
  reject: () => void;
  /** Re-open the banner so a choice can be changed or withdrawn. */
  openSettings: () => void;
}

const ConsentContext = createContext<ConsentContextProps | undefined>(undefined);

function readStored(): ConsentChoice | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'all' || v === 'essential' ? v : null;
  } catch {
    return null;
  }
}

/** Removes cookies set by the Meta Pixel when marketing consent is withdrawn. */
export function clearMarketingCookies() {
  const host = window.location.hostname;
  const domains = [host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
  for (const name of ['_fbp', '_fbc', 'fr']) {
    for (const d of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${d}`;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const [consent, setConsent] = useState<ConsentChoice | null>(null);
  const [ready, setReady] = useState(false);
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    const stored = readStored();
    setConsent(stored);
    setReady(true);
    if (!stored) {
      const timer = setTimeout(() => setBannerOpen(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const save = useCallback((choice: ConsentChoice) => {
    const previous = readStored();
    try {
      localStorage.setItem(CONSENT_KEY, choice);
    } catch {}
    setConsent(choice);
    setBannerOpen(false);
    // Withdrawing after the pixel was loaded: remove its cookies and reload so the script is gone.
    if (previous === 'all' && choice === 'essential') {
      clearMarketingCookies();
      window.location.reload();
    }
  }, []);

  return (
    <ConsentContext.Provider
      value={{
        consent,
        ready,
        bannerOpen,
        accept: () => save('all'),
        reject: () => save('essential'),
        openSettings: () => setBannerOpen(true),
      }}
    >
      {children}
    </ConsentContext.Provider>
  );
}

export const useConsent = () => {
  const ctx = useContext(ConsentContext);
  if (!ctx) throw new Error('useConsent must be used within a ConsentProvider');
  return ctx;
};
