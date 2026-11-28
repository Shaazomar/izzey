import React from 'react';
import type { Metadata } from 'next';
import AuthProvider from '@/components/AuthProvider';
import RootHtml from '@/components/site/RootHtml';

export const metadata: Metadata = {
  metadataBase: new URL('https://izzey.de'),
  title: 'Izzey ERP',
  robots: { index: false, follow: false },
  icons: { icon: '/favicon.svg' },
};

export default function ErpRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootHtml lang="en">
      <AuthProvider>{children}</AuthProvider>
    </RootHtml>
  );
}
