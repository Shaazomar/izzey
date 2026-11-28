import React from 'react';
import { formatMoney } from '@/lib/payment-status';

export interface HistoryRow {
  id?: string;
  key?: string;
  date: string;
  amount: number;
  method: string;
  status: string;
  reference?: string | null;
  confirmedByName?: string | null;
}

const METHOD_LABEL: Record<string, string> = { BANK_TRANSFER: 'Bank transfer', CASH: 'Cash', CARD: 'Card', ONLINE: 'Online' };
const STATUS_LABEL: Record<string, string> = { PAID: 'Received', PENDING: 'Awaiting confirmation', FAILED: 'Failed' };
const STATUS_STYLE: Record<string, string> = {
  PAID: 'bg-emerald-100 text-emerald-800',
  PENDING: 'bg-amber-100 text-amber-800',
  FAILED: 'bg-rose-100 text-rose-800',
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });

/** Payment history: transaction date, amount, reference. Same table for admin and customer. */
export default function PaymentHistoryTable({
  rows,
  currency,
  renderActions,
  showConfirmedBy = false,
}: {
  rows: HistoryRow[];
  currency: string;
  renderActions?: (row: HistoryRow) => React.ReactNode;
  showConfirmedBy?: boolean;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-3 shadow-xs" data-testid="payment-history">
      <h3 className="font-heading font-extrabold text-base text-slate-900">Payment History</h3>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-xs font-mono text-slate-400 border border-dashed border-slate-200 rounded-2xl">
          No payments recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead>
              <tr className="text-slate-500 uppercase tracking-wider border-b border-slate-200">
                <th className="py-2.5 pr-4 font-bold">Date</th>
                <th className="py-2.5 pr-4 font-bold text-right">Amount</th>
                <th className="py-2.5 pr-4 font-bold">Reference</th>
                <th className="py-2.5 pr-4 font-bold">Method</th>
                <th className="py-2.5 pr-4 font-bold">Status</th>
                {showConfirmedBy && <th className="py-2.5 pr-4 font-bold">Confirmed by</th>}
                {renderActions && <th className="py-2.5 font-bold text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {rows.map((r) => (
                <tr key={r.id || r.key} className={r.status === 'FAILED' ? 'opacity-60' : ''}>
                  <td className="py-3 pr-4 whitespace-nowrap">{fmtDate(r.date)}</td>
                  <td className="py-3 pr-4 text-right font-bold whitespace-nowrap">{formatMoney(r.amount, currency)}</td>
                  <td className="py-3 pr-4 break-all">{r.reference || '—'}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">{METHOD_LABEL[r.method] || r.method}</td>
                  <td className="py-3 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase whitespace-nowrap ${STATUS_STYLE[r.status] || 'bg-slate-100 text-slate-700'}`}>
                      {STATUS_LABEL[r.status] || r.status}
                    </span>
                  </td>
                  {showConfirmedBy && <td className="py-3 pr-4">{r.confirmedByName || '—'}</td>}
                  {renderActions && <td className="py-3 text-right">{renderActions(r)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
