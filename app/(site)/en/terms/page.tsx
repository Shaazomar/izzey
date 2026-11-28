import React from 'react';
import type { Metadata } from 'next';
import TermsClient from '../../(de)/terms/TermsClient';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'en',
  paths: { de: '/terms', en: '/en/terms' },
  title: 'Terms & Conditions | Izzey clean & move',
  description: 'Terms and conditions of Izzey clean & move: quotes, responsibilities, liability, cancellation and payment.',
});

export default function Page() {
  return <TermsClient />;
}
