'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { translations } from './translations';
import { usePathname } from 'next/navigation';
import type { Lang } from './site-config';
import { alternatePath, homeAnchor, homePath, legalPath, servicePath, LegalPage } from './routes';

interface LanguageContextProps {
  lang: Lang;
  t: (key: string) => any;
  /** URL of the current page in the other language. */
  otherLangHref: string;
  /** Remember an explicit language choice (cookie read by middleware for "/"). */
  rememberLang: (lang: Lang) => void;
  home: string;
  anchor: (id: string) => string;
  legal: (page: LegalPage) => string;
  service: (slugDe: string) => string;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

export const LANG_COOKIE = 'izzey_lang';

export const LanguageProvider = ({ lang, children }: { lang: Lang; children: ReactNode }) => {
  const pathname = usePathname() || homePath(lang);
  const other: Lang = lang === 'de' ? 'en' : 'de';

  const t = (key: string) => translations[lang]?.[key] ?? translations.de?.[key] ?? key;

  const rememberLang = (l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        t,
        otherLangHref: alternatePath(pathname, other),
        rememberLang,
        home: homePath(lang),
        anchor: (id) => homeAnchor(lang, id),
        legal: (page) => legalPath(lang, page),
        service: (slugDe) => servicePath(lang, slugDe),
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
