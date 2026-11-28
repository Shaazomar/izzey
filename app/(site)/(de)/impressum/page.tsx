import React from 'react';
import type { Metadata } from 'next';
import ImpressumClient from './ImpressumClient';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'de',
  paths: { de: '/impressum', en: '/en/impressum' },
  title: 'Impressum | Izzey clean & move',
  description: 'Impressum und Anbieterkennzeichnung der Izz & Hameed Dienstleistung, (haftungsbeschränkt), Berlin.',
});

export default function Page() {
  return <ImpressumClient />;
}
