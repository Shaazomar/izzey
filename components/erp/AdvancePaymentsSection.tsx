'use client';

import React from 'react';
import { Banknote, Plus, Trash2 } from 'lucide-react';
import { PAYMENT_METHODS, paymentMethodLabel } from '@/lib/payment-methods';
import { formatMoney, summarizePayments } from '@/lib/payment-status';
import { formatDate } from '@/lib/formatDate';
import type { DocumentPayment } from '@/components/document/BaseTemplate';

export interface AdvanceRow {
  key: string;
  amount: string;
  paymentDate: string;
  paymentMethod: string;
  reference: string;
  confirmDuplicate: boolean;
}

export const newAdvanceRow = (): AdvanceRow => ({
  key: Math.random().toString(36).slice(2),
  amount: '',
  paymentDate: new Date().toISOString().split('T')[0],
  paymentMethod: 'BANK_TRANSFER',
  reference: '',
  confirmDuplicate: false,
});

interface Props {
  /** Already saved confirmed payments: shown read-only, an invoice edit never changes them. */
  saved: DocumentPayment[];
  rows: AdvanceRow[];
  onChange: (rows: AdvanceRow[]) => void;
  grandTotal: number;
  currency: string;
  /** True after the server reported a possible duplicate. */
  askDuplicate: boolean;
}

const input = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:bg-white focus:border-emerald-600';
const caption = 'block text-[10px] font-bold text-slate-400 uppercase mb-1';

export default function AdvancePaymentsSection({ saved, rows, onChange, grandTotal, currency, askDuplicate }: Props) {
  const summary = summarizePayments(
    grandTotal,
    [...saved, ...rows.map((r) => ({ amount: Number(r.amount) || 0 }))].map((p) => ({ amount: p.amount, status: 'PAID' })),
    currency
  );
  const entered = saved.reduce((a, p) => a + p.amount, 0) + rows.reduce((a, r) => a + (Number(r.amount) || 0), 0);
  const tooMuch = Math.round(entered * 100) > Math.round(grandTotal * 100);
  const set = (key: string, patch: Partial<AdvanceRow>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const money = (n: number) => formatMoney(n, currency);

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs space-y-3 font-mono text-xs" data-testid="advance-section">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-slate-900 font-bold uppercase tracking-wider">
          <Banknote className="w-4 h-4 text-emerald-600" />
          <span>Advance Payments Received</span>
        </span>
        <button type="button" onClick={() => onChange([...rows, newAdvanceRow()])} data-testid="add-advance" className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1 cursor-pointer">
          <Plus className="w-3.5 h-3.5" /> Add advance
        </button>
      </div>

      {saved.length > 0 && (
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
          {saved.map((p, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 px-3 py-2">
              <span>{formatDate(p.date)} · {paymentMethodLabel(p.method)}{p.reference ? ` · Ref. ${p.reference}` : ''}</span>
              <strong>{money(p.amount)}</strong>
            </li>
          ))}
        </ul>
      )}
      {saved.length > 0 && <p className="text-[10px] text-slate-400">Saved payments are kept as recorded. Editing the invoice does not change them.</p>}

      {rows.map((r, i) => (
        <div key={r.key} className="border border-emerald-200 bg-emerald-50/40 rounded-xl p-3 space-y-2" data-testid="advance-row">
          <div className="grid grid-cols-2 gap-2">
            <label>
              <span className={caption}>Amount *</span>
              <input className={input} type="number" min="0.01" step="0.01" inputMode="decimal" value={r.amount} onChange={(e) => set(r.key, { amount: e.target.value })} aria-label={`Advance ${i + 1} amount`} />
            </label>
            <label>
              <span className={caption}>Payment date *</span>
              <input className={input} type="date" max={new Date().toISOString().split('T')[0]} value={r.paymentDate} onChange={(e) => set(r.key, { paymentDate: e.target.value })} aria-label={`Advance ${i + 1} date`} />
            </label>
            <label>
              <span className={caption}>Payment mode</span>
              <select className={input} value={r.paymentMethod} onChange={(e) => set(r.key, { paymentMethod: e.target.value })} aria-label={`Advance ${i + 1} mode`}>
                {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </label>
            <label>
              <span className={caption}>Reference / transaction no.</span>
              <input className={input} type="text" maxLength={120} value={r.reference} onChange={(e) => set(r.key, { reference: e.target.value })} aria-label={`Advance ${i + 1} reference`} />
            </label>
          </div>
          <div className="flex items-center justify-between gap-2">
            {askDuplicate ? (
              <label className="flex items-center gap-2 text-amber-800">
                <input type="checkbox" checked={r.confirmDuplicate} onChange={(e) => set(r.key, { confirmDuplicate: e.target.checked })} />
                This is a separate payment, not a duplicate
              </label>
            ) : <span />}
            <button type="button" onClick={() => onChange(rows.filter((x) => x.key !== r.key))} className="text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer">
              <Trash2 className="w-3.5 h-3.5" /> Remove
            </button>
          </div>
        </div>
      ))}

      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-50 rounded-xl p-2"><dt className="text-[10px] uppercase text-slate-500">Invoice total</dt><dd className="font-bold">{money(summary.total)}</dd></div>
        <div className="bg-emerald-50 rounded-xl p-2"><dt className="text-[10px] uppercase text-emerald-700">Advance paid</dt><dd className="font-bold text-emerald-800" data-testid="advance-paid">{money(summary.paid)}</dd></div>
        <div className="bg-rose-50 rounded-xl p-2"><dt className="text-[10px] uppercase text-rose-700">Remaining balance</dt><dd className="font-bold text-rose-700" data-testid="advance-balance">{money(summary.balance)}</dd></div>
      </dl>
      {tooMuch && <p role="alert" className="text-rose-700 font-bold">Advances ({money(entered)}) are higher than the invoice total.</p>}
    </div>
  );
}
