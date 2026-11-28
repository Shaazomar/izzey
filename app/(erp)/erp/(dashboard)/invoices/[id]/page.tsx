import React from 'react';
import { notFound } from 'next/navigation';
import { getAdminPaymentView } from '@/lib/payment-service';
import InvoiceDetailsClient from './InvoiceDetailsClient';

export const dynamic = 'force-dynamic';

export default async function InvoiceDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await getAdminPaymentView(id);
  if (!view) notFound();
  return <InvoiceDetailsClient view={JSON.parse(JSON.stringify(view))} />;
}
