'use client';

import React, { useState } from 'react';
import { X, CreditCard, Banknote, Calendar, CheckCircle2 } from 'lucide-react';
import { recordPayment } from '@/app/actions/invoices';
import { formatMoney, summarizePayments } from '@/lib/payment-status';
import { PAYMENT_METHODS } from '@/lib/payment-methods';

interface RecordPaymentModalProps {
  invoice: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: { amount: number; status: 'PAID' | 'PENDING' }) => void;
}

export default function RecordPaymentModal({ invoice, isOpen, onClose, onSuccess }: RecordPaymentModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [askDuplicate, setAskDuplicate] = useState(false);

  if (!isOpen || !invoice) return null;

  // Balance comes from the confirmed payment records (same calculation the order pages use).
  const currency = invoice.currency || 'EUR';
  const summary = summarizePayments(invoice.grandTotal, invoice.payments || [], currency);
  const outstanding = summary.balance;
  const defaultDate = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    const payload = {
      invoiceId: invoice.id,
      amount: Number(data.amount),
      paymentDate: new Date(data.paymentDate as string),
      paymentMethod: data.paymentMethod as string,
      status: (data.status as string) === 'PENDING' ? 'PENDING' : 'PAID',
      reference: (data.reference as string)?.trim() || undefined,
      notes: (data.notes as string) || undefined,
      confirmDuplicate: data.confirmDuplicate === 'on' || undefined,
    };

    const res = await recordPayment(payload);
    setLoading(false);

    if (res.success) {
      setAskDuplicate(false);
      onSuccess({ amount: payload.amount, status: payload.status as 'PAID' | 'PENDING' });
      onClose();
    } else {
      setError(res.error || 'Failed to record payment');
      if ((res as any).code === 'POSSIBLE_DUPLICATE') setAskDuplicate(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in font-body">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative space-y-6 text-slate-900">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#2E4036] text-white flex items-center justify-center">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg leading-tight text-slate-900">Record Payment</h3>
            <p className="text-xs text-slate-500 font-mono">Log transaction against invoice balance.</p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs font-mono">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-mono">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Invoice Number:</span>
              <span className="font-bold text-[#CC5833]">{invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Client:</span>
              <span className="font-bold text-slate-900">{invoice.customer?.name}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-body">
              <span className="font-bold text-slate-700">Remaining Balance:</span>
              <span className="font-extrabold text-red-600">
                {formatMoney(outstanding, currency)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-slate-500 font-bold uppercase mb-1">Payment Amount *</label>
            <input
              name="amount"
              type="number"
              step="0.01"
              max={outstanding}
              defaultValue={outstanding}
              required
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold focus:outline-none focus:bg-white focus:border-[#2E4036] transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-500 font-bold uppercase mb-1">Payment Method</label>
              <select
                name="paymentMethod"
                defaultValue="BANK_TRANSFER"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold focus:outline-none focus:bg-white focus:border-[#2E4036] cursor-pointer"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 font-bold uppercase mb-1">Payment Date</label>
              <input
                name="paymentDate"
                type="date"
                defaultValue={defaultDate}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:bg-white focus:border-[#2E4036]"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-500 font-bold uppercase mb-1">Payment Reference</label>
            <input
              name="reference"
              type="text"
              maxLength={120}
              placeholder="e.g. bank transaction ID #TRX-9842"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:bg-white focus:border-[#2E4036]"
            />
          </div>

          <div>
            <label className="block text-slate-500 font-bold uppercase mb-1">Note</label>
            <input
              name="notes"
              type="text"
              placeholder="Optional internal note"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:bg-white focus:border-[#2E4036]"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="block text-slate-500 font-bold uppercase mb-1">Payment status</legend>
            <label className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 cursor-pointer">
              <input type="radio" name="status" value="PAID" defaultChecked className="mt-0.5" />
              <span><strong>Received &amp; verified</strong><br /><span className="text-slate-500">The money is in. The order status updates now.</span></span>
            </label>
            <label className="flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
              <input type="radio" name="status" value="PENDING" className="mt-0.5" />
              <span><strong>Initiated, not yet received</strong><br /><span className="text-slate-500">Saved as pending. It does <em>not</em> change the order status until you confirm it.</span></span>
            </label>
          </fieldset>

          {askDuplicate && (
            <label className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-amber-900 cursor-pointer">
              <input type="checkbox" name="confirmDuplicate" className="mt-0.5" />
              <span>This is a separate payment, not a duplicate. Record it anyway.</span>
            </label>
          )}

          <div className="pt-4 flex justify-end gap-3 font-body">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#2E4036] hover:bg-[#1E2E25] text-white px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{loading ? 'Recording...' : 'Record Payment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
