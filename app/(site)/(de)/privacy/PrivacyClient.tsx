'use client';

import React from 'react';
import LegalLayout from '@/components/LegalLayout';
import { useLanguage } from '@/lib/LanguageContext';
import { BUSINESS_FACTS } from '@/lib/site-config';

interface LegalSection {
  title: string;
  content: string;
}

export default function PrivacyClient() {
  const { t, lang } = useLanguage();
  let sections = t('privacySections') as LegalSection[];

  // Name the hosting provider once it is configured in lib/site-config.ts
  const host = BUSINESS_FACTS.hosting;
  if (host) {
    const named =
      lang === 'de'
        ? `Diese Website wird gehostet bei: ${host.name}, ${host.address}. Beim Aufruf werden technisch notwendige Server-Logdaten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browser) verarbeitet, um die Website auszuliefern und abzusichern (Art. 6 Abs. 1 lit. f DSGVO). Mit dem Anbieter besteht ein Vertrag zur Auftragsverarbeitung nach Art. 28 DSGVO.`
        : `This website is hosted by: ${host.name}, ${host.address}. When you visit it, technically necessary server log data (IP address, date and time, page requested, browser) is processed to deliver and secure the website (Art. 6(1)(f) GDPR). A data processing agreement under Art. 28 GDPR is in place with the provider.`;
    sections = sections.map((s) => (s.title === 'Hosting' ? { ...s, content: named } : s));
  }

  return (
    <LegalLayout title={t('privacyTitle')}>
      <div className="space-y-12">
        {sections.map((section, index) => (
          <div key={index} className="space-y-4">
            <h2 className="text-2xl font-bold font-heading text-[#CC5833] tracking-wide">
              {index + 1}. {section.title}
            </h2>
            <div className="space-y-2 whitespace-pre-wrap break-words">
              {section.content}
            </div>
          </div>
        ))}
      </div>
    </LegalLayout>
  );
}
