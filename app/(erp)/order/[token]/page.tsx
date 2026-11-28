import React from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { getPublicPaymentView } from '@/lib/payment-service';
import PaymentSummaryCard from '@/components/payments/PaymentSummaryCard';
import PaymentHistoryTable from '@/components/payments/PaymentHistoryTable';
import { formatDate } from '@/lib/formatDate';

// Customer-facing and private: never indexed, never cached, always read from the database.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Order & Payment Status | Izzey clean & move',
  robots: { index: false, follow: false, nocache: true },
};

export default async function OrderStatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const view = await getPublicPaymentView(token);
  if (!view) notFound();

  return (
    <main className="min-h-screen bg-[#F2F0E9] text-slate-900 font-body py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        <header className="flex items-center justify-between gap-4">
          <div className="relative w-[150px] h-[44px]">
            <Image src="/logo.png" alt="Izzey Clean & Move" fill priority sizes="150px" className="object-contain object-left" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Order &amp; payment status</span>
        </header>

        <section className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-xs">
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div>
              <dt className="uppercase text-slate-500 font-bold text-[10px]">Order / Invoice</dt>
              <dd className="mt-1 font-bold text-[#2E4036] text-sm" data-testid="invoice-number">{view.invoiceNumber}</dd>
            </div>
            <div>
              <dt className="uppercase text-slate-500 font-bold text-[10px]">Customer</dt>
              <dd className="mt-1 font-bold text-sm font-body">{view.customerName}</dd>
            </div>
            <div>
              <dt className="uppercase text-slate-500 font-bold text-[10px]">Invoice date</dt>
              <dd className="mt-1 font-bold text-sm">{formatDate(view.issueDate)}</dd>
            </div>
            <div>
              <dt className="uppercase text-slate-500 font-bold text-[10px]">Due date</dt>
              <dd className="mt-1 font-bold text-sm">{formatDate(view.dueDate)}</dd>
            </div>
          </dl>
        </section>

        <PaymentSummaryCard summary={view.summary} />
        <PaymentHistoryTable rows={view.payments} currency={view.currency} />

        <footer className="text-center text-[11px] font-mono text-slate-500 pt-2">
          Questions about your payment? Contact us at info@izzey.de · +49 176 2170 9991
        </footer>
      </div>
    </main>
  );
}
