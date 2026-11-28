import type { Metadata } from 'next';
import { SITE_URL, META_DOMAIN_VERIFICATION, type Lang } from './site-config';

const OG_IMAGE = { url: '/og-image.jpg', width: 1200, height: 630, alt: 'Izzey clean & move' };

interface PageMetaInput {
  lang: Lang;
  /** Path of this page in each language, e.g. { de: '/impressum', en: '/en/impressum' } */
  paths: { de: string; en: string };
  title: string;
  description: string;
  noindex?: boolean;
}

/** One canonical host (izzey.de), per-page canonical/og:url, hreflang alternates. */
export function pageMetadata({ lang, paths, title, description, noindex }: PageMetaInput): Metadata {
  const abs = (p: string) => (p === '/' ? `${SITE_URL}/` : `${SITE_URL}${p}`);
  const url = abs(paths[lang]);
  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    alternates: {
      canonical: url,
      languages: { de: abs(paths.de), en: abs(paths.en), 'x-default': abs(paths.de) },
    },
    openGraph: {
      title,
      description,
      type: 'website',
      url,
      siteName: 'Izzey clean & move',
      locale: lang === 'de' ? 'de_DE' : 'en_US',
      alternateLocale: lang === 'de' ? ['en_US'] : ['de_DE'],
      images: [OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE.url] },
    icons: { icon: '/favicon.svg' },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
    ...(META_DOMAIN_VERIFICATION ? { other: { 'facebook-domain-verification': META_DOMAIN_VERIFICATION } } : {}),
  };
}

export const DEFAULTS = {
  de: {
    title: 'Umzug & Reinigung in Berlin | Izzey clean & move',
    description:
      'Umzug, Endreinigung, Wohnungsübergabe, Fenster- und Büroreinigung in Berlin und Umgebung. Angebot in 15 Minuten per WhatsApp.',
  },
  en: {
    title: 'Moving & Cleaning in Berlin | Izzey clean & move',
    description:
      'Moving, final cleaning, apartment handover, window and office cleaning in Berlin and the surrounding area. Quote in 15 minutes on WhatsApp.',
  },
};
