import React from 'react';
import type { Metadata } from 'next';
import PrivacyClient from './PrivacyClient';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'de',
  paths: { de: '/privacy', en: '/en/privacy' },
  title: 'Datenschutzerklärung | Izzey clean & move',
  description: 'Datenschutzerklärung von Izzey clean & move: Verarbeitung personenbezogener Daten, WhatsApp, Meta, Cookies und Ihre Rechte nach DSGVO.',
});

export default function Page() {
  return <PrivacyClient />;
}
