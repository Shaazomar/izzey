// Payment logic (no auth here: server actions wrap these with a session check).
import crypto from 'crypto';
import { Prisma, PaymentStatus } from '@prisma/client';
import prisma from './prisma';
import { PaymentSchema } from './validators';
import { deriveInvoiceStatus, summarizePayments } from './payment-status';

export class PaymentError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = 'PaymentError';
  }
}

export const newPublicToken = () => crypto.randomBytes(32).toString('base64url');

type Tx = Prisma.TransactionClient;

/** Serialises concurrent payment changes on one invoice (prevents lost updates / double counting). */
async function lockInvoice(tx: Tx, invoiceId: string) {
  await tx.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${invoiceId} FOR UPDATE`;
}

/**
 * Recomputes Invoice.amountPaid and Invoice.status from the actual payment records.
 * The caller must already hold the row lock (inside a transaction).
 */
export async function syncInvoicePayments(tx: Tx, invoiceId: string) {
  const invoice = await tx.invoice.findUnique({
    where: { id: invoiceId },
    select: { id: true, grandTotal: true, status: true, currency: true, payments: { select: { amount: true, status: true } } },
  });
  if (!invoice) throw new PaymentError('Invoice not found.', 404);
  const summary = summarizePayments(invoice.grandTotal.toString(), invoice.payments, invoice.currency);
  const status = deriveInvoiceStatus(invoice.status, summary);
  await tx.invoice.update({ where: { id: invoiceId }, data: { amountPaid: summary.paid, status: status as any } });
  return summary;
}

export async function recordPaymentService(data: unknown, actorName?: string | null) {
  const v = PaymentSchema.parse(data);
  const reference = v.reference?.trim() || null;

  return prisma.$transaction(
    async (tx) => {
      await lockInvoice(tx, v.invoiceId);
      const invoice = await tx.invoice.findUnique({
        where: { id: v.invoiceId },
        select: { id: true, grandTotal: true, status: true, currency: true, payments: { select: { amount: true, status: true, reference: true } } },
      });
      if (!invoice) throw new PaymentError('Invoice not found.', 404);
      if (invoice.status === 'CANCELLED') throw new PaymentError('This invoice is cancelled; payments cannot be recorded.');

      const before = summarizePayments(invoice.grandTotal.toString(), invoice.payments, invoice.currency);
      if (v.status === 'PAID' && v.amount > before.balance + 0.005) {
        throw new PaymentError(`The amount exceeds the remaining balance of ${before.balance.toFixed(2)}.`);
      }
      if (reference && invoice.payments.some((p) => p.status !== 'FAILED' && (p.reference || '').toLowerCase() === reference.toLowerCase())) {
        throw new PaymentError('A payment with this reference is already recorded for this invoice.');
      }

      const confirmed = v.status === 'PAID';
      const payment = await tx.payment.create({
        data: {
          invoiceId: v.invoiceId,
          amount: v.amount,
          paymentDate: v.paymentDate,
          paymentMethod: v.paymentMethod,
          status: confirmed ? PaymentStatus.PAID : PaymentStatus.PENDING,
          reference,
          notes: v.notes,
          confirmedAt: confirmed ? new Date() : null,
          confirmedByName: confirmed ? actorName ?? null : null,
        },
      });
      const summary = await syncInvoicePayments(tx, v.invoiceId);
      return { payment, summary };
    },
    { timeout: 15000 }
  );
}

/** Verifies a PENDING payment as received. */
export async function confirmPaymentService(paymentId: string, opts: { reference?: string | null; actorName?: string | null } = {}) {
  const existing = await prisma.payment.findUnique({ where: { id: paymentId }, select: { invoiceId: true } });
  if (!existing) throw new PaymentError('Payment not found.', 404);

  return prisma.$transaction(
    async (tx) => {
      await lockInvoice(tx, existing.invoiceId);
      const payment = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!payment) throw new PaymentError('Payment not found.', 404);
      if (payment.status === 'PAID') throw new PaymentError('This payment is already confirmed.');
      if (payment.status === 'FAILED') throw new PaymentError('A failed payment cannot be confirmed. Record a new payment instead.');

      const invoice = await tx.invoice.findUniqueOrThrow({
        where: { id: payment.invoiceId },
        select: { grandTotal: true, currency: true, status: true, payments: { select: { id: true, amount: true, status: true } } },
      });
      if (invoice.status === 'CANCELLED') throw new PaymentError('This invoice is cancelled.');
      const before = summarizePayments(invoice.grandTotal.toString(), invoice.payments, invoice.currency);
      if (Number(payment.amount) > before.balance + 0.005) {
        throw new PaymentError(`Confirming this payment would exceed the remaining balance of ${before.balance.toFixed(2)}.`);
      }
      const reference = opts.reference?.trim() || payment.reference;
      const updated = await tx.payment.update({
        where: { id: paymentId },
        data: { status: 'PAID', confirmedAt: new Date(), confirmedByName: opts.actorName ?? null, reference },
      });
      const summary = await syncInvoicePayments(tx, payment.invoiceId);
      return { payment: updated, summary };
    },
    { timeout: 15000 }
  );
}

/** Marks a PENDING payment as failed/rejected. A confirmed payment cannot be silently failed. */
export async function failPaymentService(paymentId: string) {
  const existing = await prisma.payment.findUnique({ where: { id: paymentId }, select: { invoiceId: true } });
  if (!existing) throw new PaymentError('Payment not found.', 404);

  return prisma.$transaction(
    async (tx) => {
      await lockInvoice(tx, existing.invoiceId);
      const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
      if (payment.status === 'PAID') throw new PaymentError('A confirmed payment cannot be marked as failed.');
      const updated = await tx.payment.update({ where: { id: paymentId }, data: { status: 'FAILED' } });
      const summary = await syncInvoicePayments(tx, payment.invoiceId);
      return { payment: updated, summary };
    },
    { timeout: 15000 }
  );
}

// ---------- read models (identical numbers for admin and customer) ----------

const VIEW_INCLUDE = {
  customer: { select: { name: true, companyName: true } },
  payments: { orderBy: [{ paymentDate: 'desc' as const }, { createdAt: 'desc' as const }] },
};

function baseView(invoice: any) {
  const summary = summarizePayments(invoice.grandTotal.toString(), invoice.payments, invoice.currency);
  return {
    invoiceNumber: invoice.invoiceNumber as string,
    customerName: ((invoice.billingDetails as any)?.name || invoice.customer?.name || '') as string,
    currency: invoice.currency as string,
    issueDate: invoice.issueDate.toISOString(),
    dueDate: invoice.dueDate.toISOString(),
    summary,
    invoiceStatus: invoice.status as string,
  };
}

/** Admin view: full payment history incl. pending/failed rows and who confirmed. */
export async function getAdminPaymentView(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, include: VIEW_INCLUDE });
  if (!invoice) return null;
  return {
    id: invoice.id,
    publicToken: invoice.publicToken,
    ...baseView(invoice),
    payments: invoice.payments.map((p) => ({
      id: p.id,
      date: p.paymentDate.toISOString(),
      amount: Number(p.amount),
      method: p.paymentMethod as string,
      status: p.status as string,
      reference: p.reference,
      notes: p.notes,
      confirmedAt: p.confirmedAt?.toISOString() ?? null,
      confirmedByName: p.confirmedByName,
    })),
  };
}

/** Customer view: same numbers, minus internal data (notes, staff names, ids). Failed attempts are not shown. */
export async function getPublicPaymentView(token: string) {
  if (!token || token.length < 20) return null;
  const invoice = await prisma.invoice.findUnique({ where: { publicToken: token }, include: VIEW_INCLUDE });
  if (!invoice || invoice.status === 'DRAFT') return null;
  return {
    ...baseView(invoice),
    payments: invoice.payments
      .filter((p) => p.status !== 'FAILED')
      .map((p, i) => ({
        key: String(i),
        date: p.paymentDate.toISOString(),
        amount: Number(p.amount),
        method: p.paymentMethod as string,
        status: p.status as string,
        reference: p.reference,
      })),
  };
}

export async function ensurePublicTokenService(invoiceId: string, rotate = false) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId }, select: { publicToken: true } });
  if (!invoice) throw new PaymentError('Invoice not found.', 404);
  if (invoice.publicToken && !rotate) return invoice.publicToken;
  const token = newPublicToken();
  await prisma.invoice.update({ where: { id: invoiceId }, data: { publicToken: token } });
  return token;
}
