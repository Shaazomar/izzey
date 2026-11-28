'use server';

import { revalidatePath } from 'next/cache';
import prisma from '../../lib/prisma';
import { InvoiceSchema, PaymentSchema } from '../../lib/validators';
import { InvoiceStatus, Prisma } from '@prisma/client';
import { calcInvoiceTotals } from '../../lib/invoice';
import { deriveInvoiceStatus, summarizePayments } from '../../lib/payment-status';
import {
  PaymentError,
  confirmPaymentService,
  ensurePublicTokenService,
  failPaymentService,
  getAdminPaymentView,
  newPublicToken,
  recordPaymentService,
} from '../../lib/payment-service';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../lib/auth';

export async function generateInvoiceNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `INV-${currentYear}-`;
  
  const lastInvoice = await prisma.invoice.findFirst({
    where: {
      invoiceNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      invoiceNumber: 'desc',
    },
    select: {
      invoiceNumber: true,
    },
  });

  let nextNum = 1;
  if (lastInvoice) {
    const parts = lastInvoice.invoiceNumber.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextNum = lastNum + 1;
    }
  }

  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}

const INVOICE_INCLUDE = {
  customer: true,
  items: { orderBy: { position: 'asc' as const } },
  payments: { orderBy: { paymentDate: 'desc' as const } },
};

/** Plain, JSON-safe copy (Decimals -> strings, Dates -> ISO strings) so server and client see identical data. */
function serialize<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function revalidateInvoice(id?: string) {
  try {
    revalidatePath('/erp/invoices');
    revalidatePath('/erp');
    revalidatePath('/erp/payments');
    revalidatePath('/erp/reports');
    if (id) {
      revalidatePath(`/erp/invoices/${id}`);
      revalidatePath(`/erp/invoices/${id}/preview`);
    }
  } catch (e) {
    console.warn('revalidatePath error ignored:', e);
  }
}

/** Signed-in ERP user, or null. Payment changes require one. */
async function getStaff(): Promise<{ name: string | null } | null> {
  try {
    const session = await getServerSession(authOptions);
    return session ? { name: session.user?.name ?? session.user?.email ?? null } : null;
  } catch {
    return null;
  }
}

function errorMessage(error: any, fallback: string): string {
  if (error instanceof PaymentError) return error.message;
  if (error?.code === 'P2002') {
    return 'This invoice number already exists. Please choose a different one.';
  }
  return error?.issues?.[0]?.message || error?.errors?.[0]?.message || error?.message || fallback;
}

function buildItemsAndTotals(items: any[]) {
  const totals = calcInvoiceTotals(items);
  const itemsData = items.map((item, idx) => ({
    position: idx,
    serviceName: item.serviceName,
    description: item.description,
    quantity: item.quantity,
    unit: item.unit,
    unitPrice: item.unitPrice,
    discount: item.discount,
    vatPercent: item.vatPercent,
    total: totals.lines[idx].net,
  }));
  return { totals, itemsData };
}

export async function getInvoices(query?: string) {
  try {
    const invoices = await prisma.invoice.findMany({
      where: query
        ? {
            OR: [
              { invoiceNumber: { contains: query, mode: 'insensitive' } },
              { customer: { name: { contains: query, mode: 'insensitive' } } },
              { customer: { companyName: { contains: query, mode: 'insensitive' } } },
            ],
          }
        : undefined,
      include: INVOICE_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, data: invoices };
  } catch (error: any) {
    console.error('Error fetching invoices:', error);
    return { success: false, error: error?.message || 'Failed to fetch invoices.' };
  }
}

export async function getInvoice(id: string) {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: INVOICE_INCLUDE,
    });

    if (!invoice) {
      return { success: false, error: 'Invoice not found.' };
    }

    return { success: true, data: invoice };
  } catch (error: any) {
    console.error('Error fetching invoice:', error);
    return { success: false, error: error?.message || 'Failed to fetch invoice.' };
  }
}

/** Client-callable variant of getInvoice that returns plain JSON, used to load the canonical record into the editor. */
export async function getInvoiceForEdit(id: string) {
  const res = await getInvoice(id);
  return res.success && res.data ? { success: true, data: serialize(res.data) } : res;
}

function optionalFields(v: any) {
  // `undefined` means "not supplied": Prisma skips it, so omitted fields keep their saved values.
  return {
    reference: v.reference,
    serviceDate: v.serviceDate,
    currency: v.currency,
    language: v.language,
    paymentTerms: v.paymentTerms,
    paymentMethod: v.paymentMethod,
    bankDetails: v.bankDetails,
    footerText: v.footerText,
    billingDetails: v.billingDetails === null ? Prisma.DbNull : v.billingDetails,
    companyDetails: v.companyDetails === null ? Prisma.DbNull : v.companyDetails,
  };
}

export async function createInvoice(data: any) {
  try {
    const validatedData = InvoiceSchema.parse(data);
    const { totals, itemsData } = buildItemsAndTotals(validatedData.items);

    const invoice = await prisma.$transaction(
      async (tx) => {
        let invoiceNumber = validatedData.invoiceNumber;
        if (invoiceNumber) {
          const clash = await tx.invoice.findUnique({ where: { invoiceNumber }, select: { id: true } });
          if (clash) throw new Error(`Invoice number ${invoiceNumber} already exists. Please choose a different one.`);
        } else {
          invoiceNumber = await generateInvoiceNumber();
        }

        return tx.invoice.create({
          data: {
            invoiceNumber,
            quotationId: validatedData.quotationId,
            customerId: validatedData.customerId,
            dateType: validatedData.dateType,
            issueDate: validatedData.issueDate,
            toDate: validatedData.dateType === 'CONTRACT_PERIOD' ? validatedData.toDate : null,
            dueDate: validatedData.dueDate,
            // A new invoice has no payments, so it can never start as PAID / PARTIALLY_PAID.
            status: deriveInvoiceStatus(validatedData.status, summarizePayments(totals.grandTotal, [], validatedData.currency)) as any,
            publicToken: newPublicToken(),
            subtotal: totals.netTotal,
            vatAmount: totals.vat,
            grandTotal: totals.grandTotal,
            notes: validatedData.notes,
            ...optionalFields(validatedData),
            items: { create: itemsData },
          },
          include: INVOICE_INCLUDE,
        });
      },
      { timeout: 15000 }
    );

    revalidateInvoice(invoice.id);
    return { success: true, data: serialize(invoice) };
  } catch (error: any) {
    console.error('Error creating invoice:', error);
    return { success: false, error: errorMessage(error, 'Failed to create invoice.') };
  }
}

export async function updateInvoice(id: string, data: any) {
  try {
    const validatedData = InvoiceSchema.parse(data);
    const { totals, itemsData } = buildItemsAndTotals(validatedData.items);

    const invoice = await prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Invoice" WHERE id = ${id} FOR UPDATE`;
        const existing = await tx.invoice.findUnique({
          where: { id },
          select: { id: true, invoiceNumber: true, updatedAt: true, currency: true, payments: { select: { amount: true, status: true } } },
        });
        if (!existing) throw new Error('Invoice not found. It may have been deleted.');
        // Paid amount and status always come from the confirmed payment records, never from the form.
        const paySummary = summarizePayments(totals.grandTotal, existing.payments, validatedData.currency ?? existing.currency);

        // Stale-write protection: refuse to overwrite a version the user has not seen.
        if (
          validatedData.expectedUpdatedAt &&
          new Date(validatedData.expectedUpdatedAt).getTime() !== existing.updatedAt.getTime()
        ) {
          throw new Error('This invoice was changed elsewhere since you opened it. Close the editor and reopen it to load the latest version.');
        }

        // Uniqueness: the new number must not belong to any OTHER invoice.
        const newNumber = validatedData.invoiceNumber;
        if (newNumber && newNumber !== existing.invoiceNumber) {
          const clash = await tx.invoice.findFirst({
            where: { invoiceNumber: newNumber, NOT: { id } },
            select: { id: true },
          });
          if (clash) throw new Error(`Invoice number ${newNumber} already exists. Please choose a different one.`);
        }

        await tx.invoiceItem.deleteMany({ where: { invoiceId: id } });

        // Same row is updated in place (never re-created), so payments, jobs and the quotation link are preserved.
        return tx.invoice.update({
          where: { id },
          data: {
            invoiceNumber: newNumber,
            customerId: validatedData.customerId,
            quotationId: validatedData.quotationId,
            dateType: validatedData.dateType,
            issueDate: validatedData.issueDate,
            toDate: validatedData.dateType === 'CONTRACT_PERIOD' ? validatedData.toDate : null,
            dueDate: validatedData.dueDate,
            status: deriveInvoiceStatus(validatedData.status, paySummary) as any,
            amountPaid: paySummary.paid,
            subtotal: totals.netTotal,
            vatAmount: totals.vat,
            grandTotal: totals.grandTotal,
            notes: validatedData.notes,
            ...optionalFields(validatedData),
            items: { create: itemsData },
          },
          include: INVOICE_INCLUDE,
        });
      },
      { timeout: 15000 }
    );

    revalidateInvoice(id);
    return { success: true, data: serialize(invoice) };
  } catch (error: any) {
    console.error('Error updating invoice:', error);
    return { success: false, error: errorMessage(error, 'Failed to update invoice.') };
  }
}

export async function recordPayment(data: any) {
  try {
    const staff = await getStaff();
    if (!staff) return { success: false, error: 'You must be signed in to record payments.' };

    const { payment, summary } = await recordPaymentService(data, staff.name);
    revalidateInvoice(payment.invoiceId);
    return { success: true, data: serialize(payment), summary };
  } catch (error: any) {
    console.error('Error recording payment:', error);
    return { success: false, error: errorMessage(error, 'Failed to record payment.') };
  }
}

/** Verifies a pending payment as received: this is what turns an order into "Advance Paid" / "Fully Paid". */
export async function confirmPayment(paymentId: string, reference?: string | null) {
  try {
    const staff = await getStaff();
    if (!staff) return { success: false, error: 'You must be signed in to confirm payments.' };
    const { payment, summary } = await confirmPaymentService(paymentId, { reference, actorName: staff.name });
    revalidateInvoice(payment.invoiceId);
    return { success: true, data: serialize(payment), summary };
  } catch (error: any) {
    console.error('Error confirming payment:', error);
    return { success: false, error: errorMessage(error, 'Failed to confirm payment.') };
  }
}

export async function failPayment(paymentId: string) {
  try {
    const staff = await getStaff();
    if (!staff) return { success: false, error: 'You must be signed in to update payments.' };
    const { payment, summary } = await failPaymentService(paymentId);
    revalidateInvoice(payment.invoiceId);
    return { success: true, data: serialize(payment), summary };
  } catch (error: any) {
    console.error('Error failing payment:', error);
    return { success: false, error: errorMessage(error, 'Failed to update payment.') };
  }
}

/** Payment history + totals for the admin order page (same numbers the customer sees). */
export async function getInvoicePaymentView(invoiceId: string) {
  try {
    const view = await getAdminPaymentView(invoiceId);
    return view ? { success: true, data: serialize(view) } : { success: false, error: 'Invoice not found.' };
  } catch (error: any) {
    return { success: false, error: error?.message || 'Failed to load payment details.' };
  }
}

/** Returns (creating it if needed) the secret customer-facing path for an order. `rotate` invalidates the old link. */
export async function ensureInvoicePublicLink(invoiceId: string, rotate = false) {
  try {
    const staff = await getStaff();
    if (!staff) return { success: false, error: 'You must be signed in.' };
    const token = await ensurePublicTokenService(invoiceId, rotate);
    revalidateInvoice(invoiceId);
    return { success: true, path: `/order/${token}` };
  } catch (error: any) {
    return { success: false, error: errorMessage(error, 'Failed to create the customer link.') };
  }
}

export async function updateInvoiceStatus(id: string, status: InvoiceStatus) {
  try {
    // PAID / PARTIALLY_PAID are results of confirmed payments and cannot be set by hand.
    const current = await prisma.invoice.findUnique({
      where: { id },
      select: { grandTotal: true, currency: true, payments: { select: { amount: true, status: true } } },
    });
    if (!current) return { success: false, error: 'Invoice not found.' };
    const derived = deriveInvoiceStatus(status, summarizePayments(current.grandTotal.toString(), current.payments, current.currency));

    const invoice = await prisma.invoice.update({
      where: { id },
      data: { status: derived as any },
      include: INVOICE_INCLUDE,
    });
    revalidateInvoice(id);
    return { success: true, data: serialize(invoice) };
  } catch (error: any) {
    console.error('Error updating status:', error);
    return { success: false, error: error?.message || 'Failed to update status.' };
  }
}

export async function deleteInvoice(id: string) {
  try {
    await prisma.invoice.delete({
      where: { id },
    });
    try {
      revalidatePath('/erp/invoices');
    } catch (e) {
      console.warn('revalidatePath error ignored:', e);
    }
    return { success: true };
  } catch (error: any) {
    console.error('Error deleting invoice:', error);
    return { success: false, error: error?.message || 'Failed to delete invoice.' };
  }
}
