import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, ArrowLeft } from 'lucide-react';
import type { Lang } from '@/lib/site-config';
import { whatsappUrl } from '@/lib/site-config';
import { SERVICE_PAGES, ServiceDef } from '@/lib/services';
import { homeAnchor, homePath, servicePath } from '@/lib/routes';
import TrackedLink from '@/components/TrackedLink';
import { WhatsAppIcon } from '@/components/WhatsAppFloat';

const COPY = {
  de: {
    back: 'Zur Startseite',
    includes: 'Das ist enthalten',
    from: 'ab',
    priceOnRequest: 'Individuelles Angebot in 15 Minuten',
    priceNote: 'Der Preis hängt von Größe, Zustand und Aufwand ab. Schreiben Sie uns kurz, dann erhalten Sie ein Angebot.',
    cta: 'Angebot in 15 Min per WhatsApp',
    form: 'Oder Angebot per Formular anfragen',
    other: 'Weitere Leistungen',
  },
  en: {
    back: 'Back to home',
    includes: 'What is included',
    from: 'from',
    priceOnRequest: 'Individual quote in 15 minutes',
    priceNote: 'The price depends on size, condition and effort. Send us a short message and you will receive a quote.',
    cta: 'Quote in 15 min on WhatsApp',
    form: 'Or request a quote via the form',
    other: 'More services',
  },
};

export default function ServicePage({ lang, service }: { lang: Lang; service: ServiceDef }) {
  const c = service.content[lang];
  const copy = COPY[lang];
  const price =
    service.startingPrice != null
      ? `${copy.from} ${new Intl.NumberFormat(lang === 'de' ? 'de-DE' : 'en-GB', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(service.startingPrice)}`
      : copy.priceOnRequest;

  return (
    <article className="pt-28 md:pt-36 pb-20 px-4 md:px-12 lg:px-20 xl:px-32 bg-brandBg">
      <div className="max-w-6xl mx-auto">
        <Link href={homePath(lang)} className="inline-flex items-center gap-2 text-sm font-bold text-brandBlue hover:text-brandBlueLight mb-8">
          <ArrowLeft className="w-4 h-4" /> {copy.back}
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          <div>
            <h1 className="font-body font-extrabold text-4xl md:text-5xl text-slate-900 leading-tight mb-5" data-testid="service-headline">{c.headline}</h1>
            <p className="text-lg text-slate-600 leading-relaxed mb-8">{c.intro}</p>

            <h2 className="font-body font-extrabold text-xl text-slate-900 mb-4">{copy.includes}</h2>
            <ul className="space-y-3 mb-8" data-testid="service-includes">
              {c.includes.map((item) => (
                <li key={item} className="flex items-start gap-3 text-slate-700 font-medium">
                  <span className="mt-0.5 flex items-center justify-center w-6 h-6 rounded-full bg-blue-50 text-brandBlueLight shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-8">
              <p className="font-extrabold text-xl text-brandBlue" data-testid="service-price">{price}</p>
              <p className="text-sm text-slate-500 mt-1">{copy.priceNote}</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <TrackedLink
                href={whatsappUrl(lang, c.title)}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="service-whatsapp"
                eventParams={{ content_name: `service_${service.id}` }}
                className="bg-[#25D366] hover:bg-[#1ebe5a] text-white px-7 py-4 rounded-full text-base font-extrabold flex items-center justify-center gap-2.5 shadow-lg transition-colors"
              >
                <WhatsAppIcon className="w-6 h-6" />
                <span>{copy.cta}</span>
              </TrackedLink>
              <Link
                href={homeAnchor(lang, 'book')}
                className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-7 py-4 rounded-full text-base font-extrabold flex items-center justify-center transition-colors"
              >
                {copy.form}
              </Link>
            </div>
          </div>

          <div className="relative aspect-[4/3] rounded-[2rem] overflow-hidden border border-slate-200 shadow-md bg-white">
            <Image
              src={service.image}
              alt={c.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>

        <nav aria-label={copy.other} className="mt-16 pt-8 border-t border-slate-200">
          <h2 className="font-body font-extrabold text-lg text-slate-900 mb-4">{copy.other}</h2>
          <ul className="flex flex-wrap gap-3">
            {SERVICE_PAGES.filter((s) => s.id !== service.id).map((s) => (
              <li key={s.id}>
                <Link href={servicePath(lang, s.slug.de)} className="inline-block bg-white border border-slate-200 hover:border-brandBlueLight px-4 py-2 rounded-full text-sm font-bold text-slate-700 hover:text-brandBlue transition-colors">
                  {s.content[lang].title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </article>
  );
}
