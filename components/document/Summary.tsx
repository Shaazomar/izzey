import React from 'react';
import { summarizePayments } from '@/lib/payment-status';
import type { DocumentPayment } from './BaseTemplate';

interface SummaryProps {
  subtotal: number;
  discount?: number;
  vat: number;
  total: number;
  payments?: DocumentPayment[];
  currency?: string;
  language?: 'de' | 'en' | 'both';
  vatPercent?: number;
  /** All lines are 0% VAT: show "no VAT charged" instead of a 0% VAT amount. */
  vatFree?: boolean;
  vatNote?: string | null;
}

export default function Summary({
  subtotal,
  discount,
  vat,
  total,
  payments = [],
  currency = 'EUR',
  language = 'both',
  vatPercent = 19,
  vatFree = false,
  vatNote,
}: SummaryProps) {
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: currency || 'EUR',
    }).format(val);
  };

  const getSubtotalLabel = () => {
    if (language === 'de') return 'ZWISCHENSUMME';
    if (language === 'en') return 'SUBTOTAL';
    return 'ZWISCHENSUMME / SUBTOTAL';
  };

  const getDiscountLabel = () => {
    if (language === 'de') return 'RABATT';
    if (language === 'en') return 'DISCOUNT';
    return 'RABATT / DISCOUNT';
  };

  const getVatLabel = () => {
    const pct = ` (${vatPercent}%)`;
    if (language === 'de') return `MEHRWERTSTEUER${pct}`;
    if (language === 'en') return `VAT${pct}`;
    return `MEHRWERTSTEUER${pct} / VAT${pct}`;
  };

  const getGrandTotalLabel = () => {
    if (language === 'de') return 'GESAMTBETRAG';
    if (language === 'en') return 'GRAND TOTAL';
    return 'GESAMTBETRAG / TOTAL';
  };

  // Same calculation as the order page, ledger and reports.
  const paid = summarizePayments(total, payments.map((p) => ({ amount: p.amount, status: 'PAID' })), currency);
  const text = (de: string, en: string) => (language === 'de' ? de : language === 'en' ? en : `${de} / ${en}`);
  const lessLabel =
    paid.balance > 0 ? text('ABZGL. ANZAHLUNG', 'LESS: ADVANCE RECEIVED') : text('ABZGL. ZAHLUNGEN', 'LESS: PAYMENTS RECEIVED');
  // Tighter rows only when payments are shown, to make room for them on the fixed A4 page.
  const compact = payments.length > 0;

  return (
    <div className={`w-[290px] font-mono ${compact ? 'space-y-1 text-[10px] leading-tight' : 'space-y-1.5 text-xs'}`}>
      {/* Subtotal */}
      <div className={`flex justify-between px-3 text-slate-600 ${compact ? 'py-0' : 'py-0.5'}`}>
        <span className="font-semibold">{getSubtotalLabel()}:</span>
        <span className="font-bold text-slate-900">{formatCurrency(subtotal)}</span>
      </div>

      {/* Discount (if > 0) */}
      {discount && discount > 0 ? (
        <div className="flex justify-between px-3 py-0.5 text-rose-700 font-bold border-t border-slate-200 pt-1">
          <span>{getDiscountLabel()}:</span>
          <span>-{formatCurrency(discount)}</span>
        </div>
      ) : null}

      {/* VAT, or "no VAT charged" with the legal reason */}
      {vatFree ? (
        <div data-testid="vat-free" className={`px-3 text-slate-600 border-t border-slate-200 ${compact ? 'pt-0.5' : 'py-0.5 pt-1'}`}>
          <div className="flex justify-between gap-2">
            <span className="font-semibold shrink-0 whitespace-nowrap">{language === 'de' ? 'UMSATZSTEUER' : language === 'en' ? 'VAT' : 'UMSATZSTEUER / VAT'}:</span>
            <span className="font-bold text-slate-900 text-right leading-tight">{language === 'de' ? 'nicht erhoben' : language === 'en' ? 'not charged' : 'nicht erhoben / not charged'}</span>
          </div>
          {vatNote ? <p data-testid="vat-note" className="mt-1 text-[9px] leading-snug italic text-slate-500 whitespace-pre-wrap">{vatNote}</p> : null}
        </div>
      ) : (
        <div className={`flex justify-between px-3 text-slate-600 border-t border-slate-200 ${compact ? 'pt-0.5' : 'py-0.5 pt-1'}`}>
          <span className="font-semibold">{getVatLabel()}:</span>
          <span className="font-bold text-slate-900">{formatCurrency(vat)}</span>
        </div>
      )}

      {/* Grand Total inside Moss Green Box */}
      <div className={`bg-[#2E4036] text-white rounded-xl flex justify-between items-center shadow-md border border-[#2E4036] ${compact ? 'px-3 py-1' : 'p-3'}`}>
        <span className="font-heading font-extrabold uppercase text-[10px] tracking-wider text-[#F2F0E9]/80">
          {getGrandTotalLabel()}:
        </span>
        <span className={`font-heading font-black text-white whitespace-nowrap ${compact ? 'text-sm' : 'text-lg'}`}>
          {formatCurrency(total)}
        </span>
      </div>

      {payments.length > 0 && (
        <div data-testid="invoice-payments" className="space-y-1">
          <div className="px-3">
            <div className="flex justify-between gap-2 text-emerald-800 font-bold">
              <span className="text-[9.5px] leading-tight">{lessLabel}:</span>
              <span className="whitespace-nowrap" data-testid="invoice-advance-total">-{formatCurrency(paid.paid)}</span>
            </div>
          </div>
          <div className="flex justify-between items-center gap-2 border-2 border-[#2E4036] rounded-xl px-3 py-0.5">
            <span className="font-heading font-extrabold uppercase text-[10px] tracking-wider text-[#2E4036]">{text('OFFENER BETRAG', 'BALANCE DUE')}:</span>
            <span className="font-heading font-black text-sm text-[#2E4036] whitespace-nowrap" data-testid="invoice-balance-due">{formatCurrency(paid.balance)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
