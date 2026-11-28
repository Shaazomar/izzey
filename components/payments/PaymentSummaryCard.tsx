import React from 'react';
import { PaymentSummary, formatMoney } from '@/lib/payment-status';
import PaymentStatusBadge from './PaymentStatusBadge';

/**
 * Total / paid / balance / status block. Rendered identically on the admin order page and on the
 * customer-facing order page: both pass the same PaymentSummary computed by lib/payment-status.
 */
export default function PaymentSummaryCard({ summary }: { summary: PaymentSummary }) {
  const money = (n: number) => formatMoney(n, summary.currency);
  const paidLabel = summary.state === 'ADVANCE_PAID' ? 'Advance Paid' : 'Amount Paid';

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs" data-testid="payment-summary">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-heading font-extrabold text-base text-slate-900">Payment Status</h3>
        <PaymentStatusBadge state={summary.state} size="lg" />
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
          <dt className="text-[10px] font-mono font-bold uppercase text-slate-500">Total Order Amount</dt>
          <dd className="mt-1 font-heading font-extrabold text-lg text-slate-900" data-testid="total-amount">{money(summary.total)}</dd>
        </div>
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <dt className="text-[10px] font-mono font-bold uppercase text-emerald-700">{paidLabel}</dt>
          <dd className="mt-1 font-heading font-extrabold text-lg text-emerald-800" data-testid="paid-amount">{money(summary.paid)}</dd>
        </div>
        <div className={`rounded-2xl border p-4 ${summary.balance > 0 ? 'bg-rose-50 border-rose-200' : 'bg-slate-50 border-slate-200'}`}>
          <dt className={`text-[10px] font-mono font-bold uppercase ${summary.balance > 0 ? 'text-rose-700' : 'text-slate-500'}`}>Remaining Balance</dt>
          <dd className={`mt-1 font-heading font-extrabold text-lg ${summary.balance > 0 ? 'text-rose-700' : 'text-slate-700'}`} data-testid="balance-amount">{money(summary.balance)}</dd>
        </div>
      </dl>

      <div>
        <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={summary.percentPaid} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${summary.percentPaid}%` }} />
        </div>
        <p className="mt-1.5 text-[11px] font-mono text-slate-500">{summary.percentPaid}% of the order amount received</p>
      </div>

      {summary.state === 'ADVANCE_PAID' && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          The advance payment has been received. The order is <strong>not</strong> fully paid yet: {money(summary.balance)} is still due.
        </p>
      )}
      {summary.awaitingConfirmation > 0 && (
        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
          {money(summary.awaitingConfirmation)} has been reported but is still awaiting confirmation and is not counted above.
        </p>
      )}
    </div>
  );
}
