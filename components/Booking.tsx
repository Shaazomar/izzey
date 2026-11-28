'use client';

import React, { useLayoutEffect, useRef, useState, FormEvent } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../lib/LanguageContext';
import { CONTACT, whatsappUrl } from '../lib/site-config';
import { trackMeta } from '../lib/analytics';
import TrackedLink from './TrackedLink';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

/** Service options. The German label is what is stored/sent (staff read it in the ERP); the UI label follows the language. */
export const BOOKING_SERVICES: { de: string; en: string }[] = [
  { de: 'Umzug', en: 'Moving' },
  { de: 'Umzug + Endreinigung', en: 'Moving + final cleaning' },
  { de: 'Endreinigung / Wohnungsübergabe', en: 'Final cleaning / apartment handover' },
  { de: 'Fensterreinigung', en: 'Window cleaning' },
  { de: 'Regelmäßige Wohnungsreinigung', en: 'Regular apartment cleaning' },
  { de: 'Büroreinigung', en: 'Office cleaning' },
  { de: 'Möbelmontage', en: 'Furniture assembly' },
  { de: 'Sperrmüll', en: 'Bulky waste' },
  { de: 'Sonstiges', en: 'Other' },
];

// ─── Rate-limit constants ───────────────────────────────────────────────────
const RATE_LIMIT_WINDOW_MS = 60_000; // 60-second cooldown between submissions
const RATE_LIMIT_MAX = 3;            // max submissions within the window
const STORAGE_KEY = 'izzey_form_submissions';

function getSubmissionTimestamps(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function recordSubmission(): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  const recent = getSubmissionTimestamps().filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(recent));
  } catch {}
}

function isRateLimited(): boolean {
  if (typeof window === 'undefined') return false;
  const now = Date.now();
  return getSubmissionTimestamps().filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS).length >= RATE_LIMIT_MAX;
}
// ───────────────────────────────────────────────────────────────────────────

type Status = { kind: 'idle' | 'sending' | 'success' | 'error'; message: string };

const FIELD =
  'bg-transparent border-b border-slate-200 py-3 focus:outline-none focus:border-brandBlueLight transition-colors w-full text-base text-slate-800 placeholder:text-slate-300 font-medium';
const LABEL = 'text-xs font-bold tracking-widest text-slate-400 mb-2 uppercase';

export default function Booking() {
  const { t, lang, legal } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>({ kind: 'idle', message: '' });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status.kind === 'sending') return;

    if (isRateLimited()) {
      setStatus({ kind: 'error', message: t('msgRateLimit') });
      return;
    }

    const form = e.currentTarget;
    const formData = new FormData(form);
    if (!formData.get('consent')) {
      setStatus({ kind: 'error', message: t('msgConsent') });
      return;
    }
    formData.set('lang', lang);

    setStatus({ kind: 'sending', message: t('msgSubmitting') });

    try {
      const response = await fetch('/api/booking', { method: 'POST', body: formData });
      const isJson = response.headers.get('content-type')?.includes('application/json');
      const data = isJson ? await response.json() : null;

      if (response.ok && data?.success) {
        // Lead is reported only now: the server has confirmed that the request was saved.
        trackMeta('Lead', { content_name: String(formData.get('services') || '') });
        recordSubmission();
        setStatus({ kind: 'success', message: t('msgSuccess') });
        form.reset();
      } else {
        setStatus({ kind: 'error', message: data?.message && response.status < 500 ? data.message : t('msgError') });
      }
    } catch (error) {
      console.error('Booking submission error:', error);
      setStatus({ kind: 'error', message: t('msgError') });
    }
  };

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let ctx = gsap.context(() => {
      gsap.from('.booking-elem', {
        scrollTrigger: { trigger: containerRef.current, start: 'top 80%' },
        y: 40,
        opacity: 0,
        stagger: 0.1,
        duration: 0.8,
        ease: 'power3.out',
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const sending = status.kind === 'sending';

  return (
    <section id="book" ref={containerRef} className="py-24 md:py-32 px-4 md:px-12 lg:px-20 xl:px-32 bg-brandBg min-h-screen flex items-center relative z-10">
      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-16">

        {/* Left: Contact Info */}
        <div className="flex flex-col justify-center booking-elem text-slate-800">
          <p className="font-body font-bold text-xs tracking-widest text-brandBlue uppercase mb-4 booking-elem">{t('contactTitle')}</p>
          <h2 className="font-body font-extrabold text-4xl md:text-5xl lg:text-6xl leading-tight mb-6 booking-elem" dangerouslySetInnerHTML={{ __html: t('bookTitle') }}></h2>
          <p className="font-body font-medium text-lg text-slate-600 mb-10 max-w-md booking-elem">{t('bookDesc')}</p>

          <div className="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-8 font-body font-bold text-sm booking-elem">
            <div>
              <p className="text-slate-400 text-xs tracking-wider uppercase mb-1.5">{t('bookEmail')}</p>
              <a href={`mailto:${CONTACT.email}`} className="text-brandBlue hover:text-brandBlueLight text-base border-b border-brandBlue/10 hover:border-brandBlueLight/40 transition-colors truncate block">{CONTACT.email}</a>
            </div>
            <div>
              <p className="text-slate-400 text-xs tracking-wider uppercase mb-1.5">{lang === 'de' ? 'STANDORT' : 'LOCATION'}</p>
              <span className="text-brandBlue text-base border-b border-brandBlue/10 transition-colors">{lang === 'de' ? 'Berlin und Umgebung' : 'Berlin and surroundings'}</span>
            </div>
            <div>
              <p className="text-slate-400 text-xs tracking-wider uppercase mb-1.5">WHATSAPP</p>
              <TrackedLink href={whatsappUrl(lang)} target="_blank" rel="noopener noreferrer" eventParams={{ content_name: 'whatsapp_contact' }} className="text-brandBlue hover:text-brandBlueLight text-base border-b border-brandBlue/10 hover:border-brandBlueLight/40 transition-colors">{CONTACT.phoneDisplay}</TrackedLink>
            </div>
            <div>
              <p className="text-slate-400 text-xs tracking-wider uppercase mb-1.5">{lang === 'de' ? 'TELEFON' : 'PHONE'}</p>
              <TrackedLink href={`tel:${CONTACT.phoneTel}`} eventParams={{ content_name: 'phone_contact' }} className="text-brandBlue hover:text-brandBlueLight text-base border-b border-brandBlue/10 hover:border-brandBlueLight/40 transition-colors">{CONTACT.phoneDisplay}</TrackedLink>
            </div>
          </div>
        </div>

        {/* Right: Booking Form */}
        <div className="bg-white rounded-[2.5rem] p-8 md:p-12 shadow-xl shadow-brandBlue/5 border border-slate-100 booking-elem flex flex-col justify-center">
          <form className="space-y-6 font-body" onSubmit={handleSubmit} data-testid="booking-form">

            {/* Honey Pot */}
            <input type="checkbox" name="botcheck" className="hidden" style={{ display: 'none' }} tabIndex={-1} autoComplete="off" aria-hidden="true" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col text-left">
                <label htmlFor="bk-name" className={LABEL}>{t('lblTitle')}</label>
                <input id="bk-name" type="text" name="name" required autoComplete="name" className={FIELD} placeholder={t('plName')} />
              </div>
              <div className="flex flex-col text-left">
                <label htmlFor="bk-email" className={LABEL}>{t('lblEmail')}</label>
                <input id="bk-email" type="email" name="email" required autoComplete="email" className={FIELD} placeholder={t('plEmail')} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col text-left">
                <label htmlFor="bk-phone" className={LABEL}>{t('lblPhone')}</label>
                <input id="bk-phone" type="tel" name="phone" required autoComplete="tel" className={FIELD} placeholder="+49..." />
              </div>
              <div className="flex flex-col text-left">
                <label htmlFor="bk-address" className={LABEL}>{t('lblAddress')}</label>
                <input id="bk-address" type="text" name="address" required autoComplete="street-address" className={FIELD} placeholder={t('plAddress')} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col text-left">
                <label htmlFor="bk-service" className={LABEL}>{t('lblService')}</label>
                <select id="bk-service" name="services" required defaultValue="" className={`${FIELD} cursor-pointer`}>
                  <option value="" disabled hidden>{t('optDefault')}</option>
                  {BOOKING_SERVICES.map((s) => (
                    <option key={s.de} value={s.de}>{s[lang]}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col text-left">
                <label htmlFor="bk-size" className={LABEL}>{t('lblSize')}</label>
                <input id="bk-size" type="text" name="propertySize" maxLength={60} className={FIELD} placeholder={t('plSize')} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col text-left">
                <label htmlFor="bk-date" className={LABEL}>{t('lblDate')}</label>
                <input id="bk-date" type="date" name="date" required className={FIELD} />
              </div>
              <div className="flex flex-col text-left">
                <label htmlFor="bk-time" className={LABEL}>{t('lblTime')}</label>
                <input id="bk-time" type="time" name="time" required className={FIELD} />
              </div>
            </div>

            <div className="flex items-start gap-3 text-left">
              <input id="bk-consent" type="checkbox" name="consent" value="yes" required className="mt-1 h-5 w-5 shrink-0 accent-brandBlue cursor-pointer" />
              <label htmlFor="bk-consent" className="text-sm text-slate-600 leading-relaxed cursor-pointer">
                {t('consentPre')}
                <Link href={legal('privacy')} target="_blank" className="text-brandBlue underline hover:text-brandBlueLight">{t('consentLink')}</Link>
                {t('consentPost')}
              </label>
            </div>

            <div aria-live="polite" role="status">
              {status.kind !== 'idle' && (
                <div
                  data-testid="booking-status"
                  className={`text-sm font-bold text-center mt-2 ${
                    status.kind === 'error' ? 'text-red-600' : status.kind === 'success' ? 'text-green-600' : 'text-brandBlueLight'
                  }`}
                >
                  {status.message}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={sending}
              data-testid="booking-submit"
              className="magnetic-btn w-full mt-6 bg-brandBlue hover:bg-brandBlueDark text-white py-6 md:py-7 rounded-full text-lg md:text-xl font-black uppercase tracking-wider group overflow-hidden disabled:opacity-75 disabled:cursor-not-allowed shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-300"
            >
              <span className="relative z-10 flex items-center justify-center gap-3">{sending ? t('msgSubmitting') : t('btnConfirm')}</span>
              <div className="absolute inset-0 bg-brandBlueLight translate-y-full transition-transform duration-300 ease-magnetic group-hover:translate-y-0 z-0"></div>
            </button>
          </form>
        </div>

      </div>
    </section>
  );
}
