import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { buildLedger } from '@/lib/ledger';
import { formatMoney } from '@/lib/payment-status';
import { paymentMethodLabel } from '@/lib/payment-methods';
import { formatDate } from '@/lib/formatDate';

export const dynamic = 'force-dynamic';

/** Customer ledger. Access is limited to billing roles by middleware (/erp/payments/*). */
export default async function CustomerLedgerPage({ params }: { params: Promise<{ customerId: string }> }) {
  const { customerId } = await params;
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: { invoices: { include: { payments: true } } },
  });
  if (!customer) notFound();
  const ledgers = buildLedger(customer.invoices);
  const cell = 'py-2.5 pr-4';

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Link href="/erp/payments/outstanding" className="text-xs font-bold text-[#2E4036] underline">← Outstanding report</Link>
        <h1 className="font-heading font-black text-2xl text-[#2E4036] mt-2">Customer Ledger</h1>
        <p className="text-sm font-mono text-dark/60">{customer.name}{customer.companyName ? ` · ${customer.companyName}` : ''}</p>
      </div>

      {ledgers.length === 0 && <p className="text-sm font-mono text-slate-500">No invoices for this customer yet.</p>}

      {ledgers.map((l) => {
        const money = (n: number) => formatMoney(n, l.currency);
        return (
          <section key={l.currency} className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4" data-testid="ledger">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-mono uppercase text-slate-500">Invoiced</p><p className="font-extrabold" data-testid="ledger-invoiced">{money(l.invoiced)}</p></div>
              <div className="rounded-2xl bg-emerald-50 p-4"><p className="text-[10px] font-mono uppercase text-emerald-700">Received</p><p className="font-extrabold" data-testid="ledger-received">{money(l.received)}</p></div>
              <div className="rounded-2xl bg-rose-50 p-4"><p className="text-[10px] font-mono uppercase text-rose-700">Balance</p><p className="font-extrabold" data-testid="ledger-balance">{money(l.closingBalance)}</p></div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-slate-200 uppercase text-slate-500">
                    <th className={cell}>Date</th><th className={cell}>Entry</th><th className={cell}>Reference</th>
                    <th className={`${cell} text-right`}>Invoiced</th><th className={`${cell} text-right`}>Received</th><th className={`${cell} text-right`}>Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {l.entries.map((e, i) => (
                    <tr key={i}>
                      <td className={`${cell} whitespace-nowrap`}>{formatDate(e.date)}</td>
                      <td className={cell}>
                        <Link className="underline" href={`/erp/invoices/${e.invoiceId}`}>
                          {e.type === 'INVOICE' ? `Invoice ${e.invoiceNumber}` : `Payment on ${e.invoiceNumber} (${paymentMethodLabel(e.method!)})`}
                        </Link>
                      </td>
                      <td className={`${cell} break-all`}>{e.reference || '—'}</td>
                      <td className={`${cell} text-right whitespace-nowrap`}>{e.debit ? money(e.debit) : ''}</td>
                      <td className={`${cell} text-right whitespace-nowrap`}>{e.credit ? money(e.credit) : ''}</td>
                      <td className={`${cell} text-right whitespace-nowrap font-bold`}>{money(e.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {l.awaitingConfirmation > 0 && (
              <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2">{money(l.awaitingConfirmation)} is awaiting confirmation and is not counted above.</p>
            )}
            {l.needsReview.length > 0 && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2" data-testid="ledger-review">
                Not included: {l.needsReview.map((r) => `${r.invoiceNumber} (${money(r.total)})`).join(', ')}. Stored as PAID without any payment record. Record the real payments to include them.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
