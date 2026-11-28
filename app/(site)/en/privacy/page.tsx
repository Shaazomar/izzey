import React from 'react';
import type { Metadata } from 'next';
import PrivacyClient from '../../(de)/privacy/PrivacyClient';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'en',
  paths: { de: '/privacy', en: '/en/privacy' },
  title: 'Privacy Policy | Izzey clean & move',
  description: 'Privacy policy of Izzey clean & move: how we process personal data, WhatsApp, Meta, cookies and your GDPR rights.',
});

export default function Page() {
  return <PrivacyClient />;
}
