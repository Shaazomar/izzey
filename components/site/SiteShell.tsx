import React from 'react';
import { LanguageProvider } from '@/lib/LanguageContext';
import { ConsentProvider } from '@/lib/consent';
import type { Lang } from '@/lib/site-config';
import SmoothScrollProvider from '@/components/SmoothScrollProvider';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CookieBanner from '@/components/CookieBanner';
import MetaPixel from '@/components/MetaPixel';
import WhatsAppFloat from '@/components/WhatsAppFloat';

export default function SiteShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <LanguageProvider lang={lang}>
      <ConsentProvider>
        <SmoothScrollProvider>
          <div className="w-full relative selection:bg-accent/40 selection:text-dark">
            <Navbar />
            <main id="main">{children}</main>
            <Footer />
          </div>
          <WhatsAppFloat />
          <CookieBanner />
          <MetaPixel />
        </SmoothScrollProvider>
      </ConsentProvider>
    </LanguageProvider>
  );
}
