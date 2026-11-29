'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Banknote, Check, Copy, Eye, Link2, RefreshCw, X } from 'lucide-react';
import PaymentSummaryCard from '@/components/payments/PaymentSummaryCard';
import PaymentHistoryTable from '@/components/payments/PaymentHistoryTable';
import RecordPaymentModal from '@/components/erp/RecordPaymentModal';
import StatusBadge from '@/components/erp/StatusBadge';
import { confirmPayment, failPayment, ensureInvoicePublicLink, getInvoicePaymentView } from '@/app/actions/invoices';
import { formatDate } from '@/lib/formatDate';

export default function InvoiceDetailsClient({ view: serverView }: { view: any }) {
  const router = useRouter();
  const [view, setView] = useState(serverView);
  useEffect(() => setView(serverView), [serverView]);

  /**
   * Re-reads the saved payments and shows them. router.refresh() alone was observed to leave the old totals on
   * screen after a payment, which invites staff to enter the same advance twice.
   */
  const reload = async () => {
    const res: any = await getInvoicePaymentView(serverView.id);
    if (res.success && res.data) setView(res.data);
    else setMessage({ text: 'Saved, but the page could not be refreshed. Reload the page before entering anything else.', ok: false });
    router.refresh();
  };
  const [modalOpen, setModalOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [linkPath, setLinkPath] = useState<string | null>(view.publicToken ? `/order/${view.publicToken}` : null);

  const notify = (text: string, ok = true) => setMessage({ text, ok });

  const act = async (id: string, fn: () => Promise<any>, okText: string) => {
    setBusyId(id);
    const res = await fn();
    setBusyId(null);
    if (res.success) {
      notify(okText);
      await reload();
    } else {
      notify(res.error || 'Action failed.', false);
    }
  };

  const copyLink = async (rotate = false) => {
    if (rotate && !confirm('Create a new customer link? The old link will stop working.')) return;
    const res = await ensureInvoicePublicLink(view.id, rotate);
    if (!res.success || !res.path) return notify(res.error || 'Could not create the customer link.', false);
    setLinkPath(res.path);
    const full = `${window.location.origin}${res.path}`;
    try {
      await navigator.clipboard.writeText(full);
      notify('Customer link copied to clipboard.');
    } catch {
      notify(`Customer link: ${full}`);
    }
  };

  // The modal works on an invoice-shaped object; give it exactly what it needs.
  const modalInvoice = {
    id: view.id,
    invoiceNumber: view.invoiceNumber,
    customer: { name: view.customerName },
    grandTotal: view.summary.total,
    currency: view.currency,
    payments: view.payments,
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/erp/invoices')} className="p-2 rounded-xl hover:bg-black/5 text-dark/70 cursor-pointer" title="Back to invoices">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-heading font-black text-2xl text-[#2E4036]">Order {view.invoiceNumber}</h1>
            <p className="text-xs text-dark/60 font-mono">
              {view.customerName} · Invoice date {formatDate(view.issueDate)} · Due {formatDate(view.dueDate)}
            </p>
          </div>
          <StatusBadge status={view.invoiceStatus} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <button onClick={() => router.push(`/erp/invoices/${view.id}/preview`)} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer">
            <Eye className="w-4 h-4" /> Preview PDF
          </button>
          <button onClick={() => copyLink(false)} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer" title="Copy the page your customer can open to see their payment status">
            <Copy className="w-4 h-4" /> Copy customer link
          </button>
          {linkPath && (
            <button onClick={() => copyLink(true)} className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer" title="Invalidate the old link and create a new one">
              <RefreshCw className="w-4 h-4" />
            </button>
          )}
          {view.summary.balance > 0 && view.invoiceStatus !== 'CANCELLED' && (
            <button onClick={() => setModalOpen(true)} className="px-4 py-2 rounded-xl bg-[#2E4036] hover:bg-[#1E2E25] text-white flex items-center gap-1.5 shadow-md cursor-pointer">
              <Banknote className="w-4 h-4" /> Record payment
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className={`px-4 py-2.5 rounded-xl text-xs font-mono border ${message.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'}`} role="status">
          {message.text}
        </div>
      )}

      {linkPath && (
        <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5" /> Customer page: <a className="underline" href={linkPath} target="_blank" rel="noreferrer">{linkPath}</a>
        </p>
      )}

      <PaymentSummaryCard summary={view.summary} />

      <PaymentHistoryTable
        rows={view.payments}
        currency={view.currency}
        showConfirmedBy
        renderActions={(r) =>
          r.status === 'PENDING' ? (
            <div className="flex justify-end gap-1.5 font-body">
              <button
                disabled={busyId === r.id}
                onClick={() => act(r.id!, () => confirmPayment(r.id!), 'Payment confirmed. The order status has been updated.')}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                title="Money has been received and verified"
              >
                <Check className="w-3.5 h-3.5" /> Confirm received
              </button>
              <button
                disabled={busyId === r.id}
                onClick={() => confirm('Mark this payment as failed?') && act(r.id!, () => failPayment(r.id!), 'Payment marked as failed.')}
                className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-rose-50 text-rose-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" /> Failed
              </button>
            </div>
          ) : null
        }
      />

      <RecordPaymentModal
        invoice={modalInvoice}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={({ status }) => {
          notify(status === 'PAID' ? 'Payment recorded and confirmed.' : 'Payment saved as pending. It will count once you confirm it.');
          void reload();
        }}
      />
    </div>
  );
}
