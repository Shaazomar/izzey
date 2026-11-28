// Single source of truth for an order's (invoice's) payment state.
// Pure module: used by server actions, the admin pages AND the customer-facing page, so both always agree.
//
// Rules
//  - Only payments with status PAID count ("received and verified"). PENDING (initiated, not yet verified)
//    and FAILED payments never change the paid amount or the status.
//  - Payment status is derived from those records every time; it is never typed in by hand.

export type PaymentState = 'PAYMENT_PENDING' | 'ADVANCE_PAID' | 'FULLY_PAID';

export interface PaymentLike {
  id?: string;
  amount: number | string | { toString(): string };
  status: 'PENDING' | 'PAID' | 'FAILED' | string;
  paymentDate?: Date | string;
}

export interface PaymentSummary {
  currency: string;
  total: number;
  /** Sum of confirmed (PAID) payments. */
  paid: number;
  /** Total minus paid, never negative. */
  balance: number;
  /** Sum of payments that were entered but are not verified yet. They are NOT counted in `paid`. */
  awaitingConfirmation: number;
  state: PaymentState;
  /** 0-100, for progress bars. */
  percentPaid: number;
}

export const PAYMENT_STATE_LABEL: Record<PaymentState, string> = {
  PAYMENT_PENDING: 'Payment Pending',
  ADVANCE_PAID: 'Advance Paid',
  FULLY_PAID: 'Fully Paid',
};

const cents = (n: number) => Math.round((n + Number.EPSILON) * 100);
const fromCents = (c: number) => c / 100;

export function summarizePayments(
  grandTotal: number | string | { toString(): string },
  payments: PaymentLike[] = [],
  currency = 'EUR'
): PaymentSummary {
  const totalC = cents(Number(grandTotal.toString()) || 0);
  let paidC = 0;
  let pendingC = 0;
  for (const p of payments) {
    const c = cents(Number(p.amount.toString()) || 0);
    if (p.status === 'PAID') paidC += c;
    else if (p.status === 'PENDING') pendingC += c;
  }
  const balanceC = Math.max(totalC - paidC, 0);
  const state: PaymentState =
    paidC <= 0 ? 'PAYMENT_PENDING' : paidC >= totalC ? 'FULLY_PAID' : 'ADVANCE_PAID';

  return {
    currency,
    total: fromCents(totalC),
    paid: fromCents(paidC),
    balance: fromCents(balanceC),
    awaitingConfirmation: fromCents(pendingC),
    state,
    percentPaid: totalC > 0 ? Math.min(100, Math.round((paidC / totalC) * 100)) : paidC > 0 ? 100 : 0,
  };
}

export function formatMoney(amount: number, currency = 'EUR'): string {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: currency || 'EUR' }).format(amount);
}

/**
 * Invoice.status that matches the confirmed payments. Manual statuses that do not depend on money
 * (DRAFT, SENT, OVERDUE, CANCELLED) are kept; PAID / PARTIALLY_PAID can only come from real payments.
 */
export function deriveInvoiceStatus(requested: string, summary: PaymentSummary): string {
  if (requested === 'CANCELLED') return 'CANCELLED';
  if (summary.state === 'FULLY_PAID') return 'PAID';
  if (summary.state === 'ADVANCE_PAID') return 'PARTIALLY_PAID';
  // nothing confirmed: a PAID / PARTIALLY_PAID label would be false
  if (requested === 'PAID' || requested === 'PARTIALLY_PAID') return 'SENT';
  return requested;
}
