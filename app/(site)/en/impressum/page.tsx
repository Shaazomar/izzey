import React from 'react';
import type { Metadata } from 'next';
import ImpressumClient from '../../(de)/impressum/ImpressumClient';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'en',
  paths: { de: '/impressum', en: '/en/impressum' },
  title: 'Legal Notice (Impressum) | Izzey clean & move',
  description: 'Legal notice and provider information of Izz & Hameed Dienstleistung, (haftungsbeschränkt), Berlin.',
});

export default function Page() {
  return <ImpressumClient />;
}
