import React from 'react';
import { PAYMENT_STATE_LABEL, PaymentState } from '@/lib/payment-status';

const STYLES: Record<PaymentState, string> = {
  PAYMENT_PENDING: 'bg-slate-100 text-slate-700 border-slate-300',
  ADVANCE_PAID: 'bg-amber-100 text-amber-800 border-amber-300',
  FULLY_PAID: 'bg-emerald-100 text-emerald-800 border-emerald-300',
};

export default function PaymentStatusBadge({ state, size = 'sm' }: { state: PaymentState; size?: 'sm' | 'lg' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border font-mono font-bold uppercase tracking-wider whitespace-nowrap ${STYLES[state]} ${
        size === 'lg' ? 'px-4 py-1.5 text-xs' : 'px-2.5 py-1 text-[10px]'
      }`}
    >
      {PAYMENT_STATE_LABEL[state]}
    </span>
  );
}
