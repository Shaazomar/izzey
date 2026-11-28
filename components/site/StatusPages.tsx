'use client';

import React from 'react';

const TEXT = {
  de: {
    nfTitle: 'Seite nicht gefunden',
    nfText: 'Diese Seite gibt es nicht (mehr). Zurück zur Startseite oder direkt ein Angebot anfragen.',
    errTitle: 'Etwas ist schiefgelaufen',
    errText: 'Bitte laden Sie die Seite neu. Wenn das Problem bleibt, schreiben Sie uns per WhatsApp oder E-Mail.',
    home: 'Zur Startseite',
    retry: 'Erneut versuchen',
  },
  en: {
    nfTitle: 'Page not found',
    nfText: 'This page does not exist (any more). Go back to the home page or request a quote directly.',
    errTitle: 'Something went wrong',
    errText: 'Please reload the page. If the problem persists, contact us on WhatsApp or by email.',
    home: 'Back to home',
    retry: 'Try again',
  },
};

const wrap = 'min-h-screen bg-[#F2F0E9] text-slate-900 flex flex-col items-center justify-center p-6';
const btn = 'bg-brandBlue hover:bg-brandBlueDark text-white px-8 py-3.5 rounded-full text-base font-bold inline-flex items-center justify-center transition-colors shadow-lg';

export function NotFoundView({ lang }: { lang: 'de' | 'en' }) {
  const t = TEXT[lang];
  return (
    <div className={wrap}>
      <div className="text-center max-w-xl space-y-6">
        <p className="font-heading font-extrabold text-7xl md:text-8xl text-brandBlue tracking-tighter">404</p>
        <h1 className="font-body font-extrabold text-3xl md:text-4xl">{t.nfTitle}</h1>
        <p className="font-body text-slate-600 text-lg">{t.nfText}</p>
        <a href={lang === 'de' ? '/' : '/en'} className={btn}>{t.home}</a>
      </div>
    </div>
  );
}

export function ErrorView({ lang, reset }: { lang: 'de' | 'en'; reset: () => void }) {
  const t = TEXT[lang];
  return (
    <div className={wrap}>
      <div className="text-center max-w-xl space-y-6">
        <h1 className="font-body font-extrabold text-3xl md:text-4xl">{t.errTitle}</h1>
        <p className="font-body text-slate-600 text-lg">{t.errText}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={reset} className={btn}>{t.retry}</button>
          <a href={lang === 'de' ? '/' : '/en'} className="border border-slate-300 hover:bg-white text-slate-800 px-8 py-3.5 rounded-full text-base font-bold inline-flex items-center justify-center transition-colors">{t.home}</a>
        </div>
      </div>
    </div>
  );
}
