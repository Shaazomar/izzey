import React from 'react';
import type { Metadata } from 'next';
import RootHtml from '@/components/site/RootHtml';
import SiteShell from '@/components/site/SiteShell';
import { DEFAULTS, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'de',
  paths: { de: '/', en: '/en' },
  ...DEFAULTS.de,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootHtml lang="de">
      <SiteShell lang="de">{children}</SiteShell>
    </RootHtml>
  );
}
