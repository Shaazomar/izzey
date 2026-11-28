import React from 'react';
import '../../styles/globals.css';
import { fontClassNames } from '@/lib/fonts';

/** <html>/<body> for every root layout. `lang` is rendered statically per layout (de, en). */
export default function RootHtml({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${fontClassNames} scroll-smooth bg-[#F2F0E9] text-[#1A1A1A]`}>
      <body className="antialiased font-body">
        {/* Global CSS Noise Overlay */}
        <svg className="no-print pointer-events-none fixed inset-0 z-50 h-full w-full opacity-5 mix-blend-overlay" aria-hidden="true">
          <filter id="noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#noise)" />
        </svg>
        {children}
      </body>
    </html>
  );
}
