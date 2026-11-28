'use client';

import React from 'react';
import LegalLayout from '@/components/LegalLayout';
import { useLanguage } from '@/lib/LanguageContext';
import { BUSINESS_FACTS } from '@/lib/site-config';

export default function ImpressumClient() {
  const { t, lang } = useLanguage();
  let content = t('impressumContent') as string;

  // Show the VAT ID as soon as one is entered in lib/site-config.ts
  if (BUSINESS_FACTS.vatId) {
    const none = lang === 'de' ? 'Derzeit keine Umsatzsteuer-Identifikationsnummer vorhanden.' : 'Currently no VAT identification number available.';
    content = content.replace(none, BUSINESS_FACTS.vatId);
  }

  return (
    <LegalLayout title={t('impressumTitle')}>
      <div className="space-y-8">
        <div className="space-y-2 whitespace-pre-wrap">{content}</div>
      </div>
    </LegalLayout>
  );
}
