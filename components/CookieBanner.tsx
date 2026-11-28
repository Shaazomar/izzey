'use client';

import React from 'react';
import Link from 'next/link';
import { useLanguage } from '../lib/LanguageContext';
import { useConsent } from '../lib/consent';

export default function CookieBanner() {
  const { t, legal } = useLanguage();
  const { bannerOpen, accept, reject } = useConsent();

  if (!bannerOpen) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[200] p-4 md:p-6 pointer-events-none"
      role="dialog"
      aria-modal="false"
      aria-label={t('cookieSettings')}
      data-testid="cookie-banner"
    >
      <div className="max-w-5xl mx-auto bg-[#111111] text-[#F2F0E9] p-6 md:p-8 rounded-3xl shadow-2xl border border-white/10 pointer-events-auto flex flex-col md:flex-row items-center gap-6 md:gap-12 animate-slide-up">
        <div className="flex-1">
          <p className="font-body text-sm leading-relaxed text-[#F2F0E9]/80">
            {t('cookieText')}{' '}
            <Link href={legal('privacy')} className="underline hover:text-white">{t('cookieMore')}</Link>
          </p>
        </div>
        <div className="flex flex-col sm:flex-row w-full md:w-auto gap-3 shrink-0">
          <button
            onClick={reject}
            data-testid="cookie-reject"
            className="px-6 py-3 rounded-full text-xs font-bold font-mono tracking-widest border border-white/20 hover:bg-white/5 transition-colors text-center"
          >
            {t('cookieReject')}
          </button>
          <button
            onClick={accept}
            data-testid="cookie-accept"
            className="px-6 py-3 rounded-full text-xs font-bold font-mono tracking-widest bg-[#CC5833] hover:bg-[#CC5833]/90 text-white transition-colors text-center"
          >
            {t('cookieAcceptAll')}
          </button>
        </div>
      </div>
    </div>
  );
}
