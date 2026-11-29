/**
 * Customer ledger and outstanding report. Nothing is stored twice: both are derived from the invoices and their
 * payment rows, using the same payment calculation as the invoice, order page and PDF.
 */
import { summarizePayments } from './payment-status';

export interface LedgerInvoice {
  id: string;
  invoiceNumber: string;
  status: string;
  currency: string;
  issueDate: Date | string;
  dueDate: Date | string;
  grandTotal: number | string | { toString(): string };
  payments: {
    amount: number | string | { toString(): string };
    status: string;
    paymentDate: Date | string;
    paymentMethod: string;
    reference?: string | null;
  }[];
}

export interface LedgerEntry {
  date: string;
  type: 'INVOICE' | 'PAYMENT';
  invoiceId: string;
  invoiceNumber: string;
  method?: string;
  reference?: string | null;
  debit: number;
  credit: number;
  /** Running balance: positive = the customer owes; negative = credit (e.g. advance dated before the invoice). */
  balance: number;
}

export interface OutstandingRow {
  invoiceId: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  total: number;
  paid: number;
  balance: number;
  awaitingConfirmation: number;
  daysOverdue: number;
}

export interface CurrencyLedger {
  currency: string;
  entries: LedgerEntry[];
  invoiced: number;
  received: number;
  closingBalance: number;
  outstanding: OutstandingRow[];
  outstandingTotal: number;
  /** Announced but unverified money; not part of any balance. */
  awaitingConfirmation: number;
  /** Stored as PAID but without payment records: excluded from all totals and listed for manual review. */
  needsReview: { invoiceId: string; invoiceNumber: string; total: number }[];
}

const cents = (v: { toString(): string } | number | string) => Math.round(Number(v.toString()) * 100);
const iso = (d: Date | string) => new Date(d).toISOString().slice(0, 10);

export const isUnverifiedPaid = (inv: Pick<LedgerInvoice, 'status' | 'payments'>) => inv.status === 'PAID' && inv.payments.length === 0;

export function buildLedger(invoices: LedgerInvoice[], today: Date = new Date()): CurrencyLedger[] {
  const byCurrency = new Map<string, LedgerInvoice[]>();
  for (const inv of invoices) {
    const key = inv.currency || 'EUR';
    byCurrency.set(key, [...(byCurrency.get(key) || []), inv]);
  }

  return [...byCurrency.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, list]) => {
      const raw: (Omit<LedgerEntry, 'balance'> & { order: number })[] = [];
      const outstanding: OutstandingRow[] = [];
      const needsReview: CurrencyLedger['needsReview'] = [];
      let pending = 0;

      for (const inv of list) {
        const confirmed = inv.payments.filter((p) => p.status === 'PAID');
        if (isUnverifiedPaid(inv)) {
          needsReview.push({ invoiceId: inv.id, invoiceNumber: inv.invoiceNumber, total: cents(inv.grandTotal) / 100 });
          continue;
        }
        // Billed = a real invoice: not cancelled, and not an untouched draft.
        const billed = inv.status !== 'CANCELLED' && (inv.status !== 'DRAFT' || confirmed.length > 0);
        if (billed) {
          raw.push({ order: 0, date: iso(inv.issueDate), type: 'INVOICE', invoiceId: inv.id, invoiceNumber: inv.invoiceNumber, debit: cents(inv.grandTotal) / 100, credit: 0 });
        }
        // Money received is always shown, even if the invoice was cancelled later (it is then a customer credit).
        for (const p of confirmed) {
          raw.push({ order: 1, date: iso(p.paymentDate), type: 'PAYMENT', invoiceId: inv.id, invoiceNumber: inv.invoiceNumber, method: p.paymentMethod, reference: p.reference ?? null, debit: 0, credit: cents(p.amount) / 100 });
        }
        if (billed) {
          const s = summarizePayments(inv.grandTotal, inv.payments, currency);
          pending += cents(s.awaitingConfirmation);
          if (s.balance > 0) {
            const due = iso(inv.dueDate);
            const days = Math.floor((Date.parse(iso(today)) - Date.parse(due)) / 86_400_000);
            outstanding.push({ invoiceId: inv.id, invoiceNumber: inv.invoiceNumber, issueDate: iso(inv.issueDate), dueDate: due, total: s.total, paid: s.paid, balance: s.balance, awaitingConfirmation: s.awaitingConfirmation, daysOverdue: Math.max(days, 0) });
          }
        }
      }

      raw.sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order || a.invoiceNumber.localeCompare(b.invoiceNumber));
      let running = 0;
      const entries: LedgerEntry[] = raw.map(({ order: _order, ...e }) => {
        running += cents(e.debit) - cents(e.credit);
        return { ...e, balance: running / 100 };
      });
      const sum = (values: number[]) => values.reduce((a, v) => a + cents(v), 0) / 100;

      return {
        currency,
        entries,
        invoiced: sum(entries.map((e) => e.debit)),
        received: sum(entries.map((e) => e.credit)),
        closingBalance: running / 100,
        outstanding: outstanding.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
        outstandingTotal: sum(outstanding.map((o) => o.balance)),
        awaitingConfirmation: pending / 100,
        needsReview,
      };
    });
}
