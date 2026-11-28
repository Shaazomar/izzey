import React from 'react';
import type { Metadata } from 'next';
import TermsClient from './TermsClient';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'de',
  paths: { de: '/terms', en: '/en/terms' },
  title: 'Allgemeine Geschäftsbedingungen | Izzey clean & move',
  description: 'Geschäftsbedingungen von Izzey clean & move: Angebote, Pflichten, Haftung, Stornierung und Zahlung.',
});

export default function Page() {
  return <TermsClient />;
}
