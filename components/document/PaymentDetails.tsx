import React from 'react';
import { paymentMethodLabel } from '@/lib/payment-methods';
import { formatDate } from '@/lib/formatDate';
import { formatMoney } from '@/lib/payment-status';
import type { DocumentPayment } from './BaseTemplate';

/** The A4 page has a fixed height: beyond this many rows, older payments are printed as one combined line. */
const MAX_PAYMENT_LINES = 5;

/**
 * Date, mode and transaction reference of each payment deducted in the totals. It sits under the notes, beside the
 * (taller) totals column, so listing payments does not push the page content down.
 */
export default function PaymentDetails({
  payments,
  currency = 'EUR',
  language = 'both',
}: {
  payments: DocumentPayment[];
  currency?: string;
  language?: 'de' | 'en' | 'both';
}) {
  if (!payments.length) return null;
  const text = (de: string, en: string) => (language === 'de' ? de : language === 'en' ? en : `${de} / ${en}`);
  const hidden = payments.length > MAX_PAYMENT_LINES ? payments.slice(0, payments.length - MAX_PAYMENT_LINES + 1) : [];
  const listed = payments.slice(hidden.length);

  return (
    <div data-testid="invoice-payment-details" className="mt-2 px-1 text-[8.5px] font-mono leading-tight text-slate-600">
      <p className="font-bold uppercase text-[#2E4036] mb-0.5">{text('ERHALTENE ZAHLUNGEN', 'PAYMENTS RECEIVED')}</p>
      {hidden.length > 0 && (
        <div className="flex justify-between gap-2">
          <span>{hidden.length} {text('frühere Zahlungen', 'earlier payments')}</span>
          <span className="whitespace-nowrap">{formatMoney(hidden.reduce((a, p) => a + p.amount, 0), currency)}</span>
        </div>
      )}
      {listed.map((p, i) => (
        <div key={i} className="flex justify-between gap-2">
          <span className="min-w-0 break-words">
            {formatDate(p.date)} · {paymentMethodLabel(p.method, language)}
            {p.reference ? ` · Ref. ${p.reference}` : ''}
          </span>
          <span className="whitespace-nowrap">{formatMoney(p.amount, currency)}</span>
        </div>
      ))}
    </div>
  );
}
