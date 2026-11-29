import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { buildLedger } from '@/lib/ledger';
import { formatMoney } from '@/lib/payment-status';
import { formatDate } from '@/lib/formatDate';
import DataLoadError from '@/components/erp/DataLoadError';

export const dynamic = 'force-dynamic';

async function loadCustomers() {
  return prisma.customer.findMany({
    where: { invoices: { some: {} } },
    include: { invoices: { include: { payments: true } } },
    orderBy: { name: 'asc' },
  });
}

/** Outstanding report: every open balance per customer. Billing roles only (middleware: /erp/payments/*). */
export default async function OutstandingPage() {
  let customers: Awaited<ReturnType<typeof loadCustomers>>;
  try {
    customers = await loadCustomers();
  } catch (e) {
    console.error('Outstanding report failed:', e);
    return <DataLoadError what="outstanding balances" />;
  }

  const rows = customers.flatMap((c) => buildLedger(c.invoices).map((ledger) => ({ customer: c, ledger })));
  const open = rows.filter((r) => r.ledger.outstanding.length > 0);
  const review = rows.filter((r) => r.ledger.needsReview.length > 0);
  const totals = new Map<string, number>();
  for (const { ledger } of open) totals.set(ledger.currency, Math.round(((totals.get(ledger.currency) || 0) + ledger.outstandingTotal) * 100) / 100);
  const cell = 'py-2.5 pr-4';

  return (
    <div className="space-y-6">
      <div>
        <Link href="/erp/payments" className="text-xs font-bold text-[#2E4036] underline">← Payments</Link>
        <h1 className="font-heading font-black text-2xl text-[#2E4036] mt-2">Outstanding Report</h1>
        <p className="text-sm font-mono" data-testid="outstanding-total">
          Total outstanding: {totals.size ? [...totals].map(([cur, v]) => formatMoney(v, cur)).join(' + ') : formatMoney(0)}
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-3xl p-6 overflow-x-auto">
        {open.length === 0 ? (
          <p className="text-sm font-mono text-slate-500">No outstanding balances.</p>
        ) : (
          <table className="w-full text-left text-xs font-mono" data-testid="outstanding-table">
            <thead>
              <tr className="border-b border-slate-200 uppercase text-slate-500">
                <th className={cell}>Customer</th><th className={cell}>Invoice</th><th className={cell}>Due</th>
                <th className={`${cell} text-right`}>Total</th><th className={`${cell} text-right`}>Paid</th><th className={`${cell} text-right`}>Balance</th><th className={`${cell} text-right`}>Days overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {open.flatMap(({ customer, ledger }) =>
                ledger.outstanding.map((o) => (
                  <tr key={o.invoiceId}>
                    <td className={cell}><Link className="underline font-bold" href={`/erp/payments/ledger/${customer.id}`}>{customer.name}</Link></td>
                    <td className={cell}><Link className="underline" href={`/erp/invoices/${o.invoiceId}`}>{o.invoiceNumber}</Link></td>
                    <td className={cell}>{formatDate(o.dueDate)}</td>
                    <td className={`${cell} text-right whitespace-nowrap`}>{formatMoney(o.total, ledger.currency)}</td>
                    <td className={`${cell} text-right whitespace-nowrap`}>{formatMoney(o.paid, ledger.currency)}</td>
                    <td className={`${cell} text-right whitespace-nowrap font-bold text-rose-700`}>{formatMoney(o.balance, ledger.currency)}</td>
                    <td className={`${cell} text-right`}>{o.daysOverdue || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </section>

      {review.length > 0 && (
        <section className="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-xs font-mono text-amber-900 space-y-1" data-testid="needs-review">
          <h2 className="font-heading font-extrabold text-base">Needs review (not included in the total)</h2>
          <p>These invoices are stored as PAID but have no payment record.</p>
          <ul className="list-disc pl-5">
            {review.flatMap(({ customer, ledger }) =>
              ledger.needsReview.map((r) => (
                <li key={r.invoiceId}>
                  <Link className="underline" href={`/erp/invoices/${r.invoiceId}`}>{r.invoiceNumber}</Link> · {customer.name} · {formatMoney(r.total, ledger.currency)}
                </li>
              ))
            )}
          </ul>
        </section>
      )}
    </div>
  );
}
