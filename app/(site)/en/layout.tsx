import React from 'react';
import type { Metadata } from 'next';
import RootHtml from '@/components/site/RootHtml';
import SiteShell from '@/components/site/SiteShell';
import { DEFAULTS, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  lang: 'en',
  paths: { de: '/', en: '/en' },
  ...DEFAULTS.en,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootHtml lang="en">
      <SiteShell lang="en">{children}</SiteShell>
    </RootHtml>
  );
}
