// Run with: DB_URL=postgresql://... npm test   (needs a migrated, disposable database)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import prisma from '../lib/prisma';
import { createInvoice, updateInvoice, updateInvoiceStatus } from '../app/actions/invoices';
import {
  recordPaymentService,
  confirmPaymentService,
  failPaymentService,
  getAdminPaymentView,
  getPublicPaymentView,
  ensurePublicTokenService,
} from '../lib/payment-service';
import { summarizePayments, deriveInvoiceStatus } from '../lib/payment-status';
import PaymentSummaryCard from '../components/payments/PaymentSummaryCard';
import PaymentHistoryTable from '../components/payments/PaymentHistoryTable';

const uniq = Date.now().toString(36);
let customerId = '';
let n = 0;

before(async () => {
  const c = await prisma.customer.create({ data: { name: `Pay Kunde ${uniq}`, email: `pay-${uniq}@x.de`, address: 'Str. 1', city: 'Berlin' } });
  customerId = c.id;
});
after(async () => {
  await prisma.invoice.deleteMany({ where: { invoiceNumber: { startsWith: `PAY-${uniq}` } } });
  await prisma.customer.deleteMany({ where: { id: customerId } });
  await prisma.$disconnect();
});

/** Invoice whose grand total is exactly 50 000 (net 42 016.81 + 19% VAT is awkward, so use vat 0). */
async function makeInvoice(over: any = {}) {
  const res: any = await createInvoice({
    invoiceNumber: `PAY-${uniq}-${++n}`,
    customerId,
    issueDate: '2026-11-01',
    dueDate: '2026-11-15',
    status: 'SENT',
    items: [{ serviceName: 'Umzug', quantity: 1, unit: 'Pauschale', unitPrice: 50000, discount: 0, vatPercent: 0 }],
    ...over,
  });
  assert.equal(res.success, true, res.error);
  return res.data as any;
}
const db = (id: string) => prisma.invoice.findUniqueOrThrow({ where: { id }, include: { payments: true } });

test('summary: the example order (total 50 000, advance 15 000, balance 35 000)', () => {
  const s = summarizePayments('50000', [{ amount: '15000', status: 'PAID' }], 'INR');
  assert.deepEqual([s.total, s.paid, s.balance, s.state], [50000, 15000, 35000, 'ADVANCE_PAID']);
  assert.equal(s.percentPaid, 30);
});

test('summary: pending is never counted; failed is ignored; full and over-payment; float safety', () => {
  const none = summarizePayments(100, [], 'EUR');
  assert.equal(none.state, 'PAYMENT_PENDING');
  const pendingOnly = summarizePayments(100, [{ amount: 40, status: 'PENDING' }]);
  assert.equal(pendingOnly.state, 'PAYMENT_PENDING');
  assert.equal(pendingOnly.paid, 0);
  assert.equal(pendingOnly.awaitingConfirmation, 40);
  assert.equal(summarizePayments(100, [{ amount: 100, status: 'FAILED' }]).state, 'PAYMENT_PENDING');
  assert.equal(summarizePayments(100, [{ amount: 100, status: 'PAID' }]).state, 'FULLY_PAID');
  assert.equal(summarizePayments(100, [{ amount: 60, status: 'PAID' }, { amount: 40, status: 'PAID' }]).state, 'FULLY_PAID');
  const over = summarizePayments(100, [{ amount: 120, status: 'PAID' }]);
  assert.deepEqual([over.state, over.balance], ['FULLY_PAID', 0]);
  const floats = summarizePayments(0.3, [{ amount: 0.1, status: 'PAID' }, { amount: 0.2, status: 'PAID' }]);
  assert.deepEqual([floats.state, floats.balance], ['FULLY_PAID', 0]);
});

test('invoice status can only become PAID / PARTIALLY_PAID through real payments', () => {
  const pending = summarizePayments(100, []);
  assert.equal(deriveInvoiceStatus('PAID', pending), 'SENT');
  assert.equal(deriveInvoiceStatus('PARTIALLY_PAID', pending), 'SENT');
  assert.equal(deriveInvoiceStatus('DRAFT', pending), 'DRAFT');
  assert.equal(deriveInvoiceStatus('OVERDUE', pending), 'OVERDUE');
  assert.equal(deriveInvoiceStatus('SENT', summarizePayments(100, [{ amount: 10, status: 'PAID' }])), 'PARTIALLY_PAID');
  assert.equal(deriveInvoiceStatus('SENT', summarizePayments(100, [{ amount: 100, status: 'PAID' }])), 'PAID');
  assert.equal(deriveInvoiceStatus('CANCELLED', summarizePayments(100, [{ amount: 100, status: 'PAID' }])), 'CANCELLED');
});

test('creating or editing an order never marks it paid by itself', async () => {
  const inv = await makeInvoice({ status: 'PAID' }); // admin tries to create it as already paid
  assert.equal(inv.status, 'SENT');
  assert.equal(Number(inv.amountPaid), 0);
  assert.ok(inv.publicToken && inv.publicToken.length >= 40, 'every new order gets a secret link token');

  const viaStatus: any = await updateInvoiceStatus(inv.id, 'PAID' as any);
  assert.equal(viaStatus.data.status, 'SENT');

  const viaEdit: any = await updateInvoice(inv.id, {
    invoiceNumber: inv.invoiceNumber, customerId, issueDate: '2026-11-01', dueDate: '2026-11-15', status: 'PARTIALLY_PAID',
    items: [{ serviceName: 'Umzug', quantity: 1, unit: 'Pauschale', unitPrice: 50000, discount: 0, vatPercent: 0 }],
  });
  assert.equal(viaEdit.success, true, viaEdit.error);
  assert.equal(viaEdit.data.status, 'SENT');
});

test('workflow: pending payment does not count; confirming it makes the order "Advance Paid"; the rest makes it "Fully Paid"', async () => {
  const inv = await makeInvoice();

  // 1. admin enters a payment as "initiated": nothing changes
  const init = await recordPaymentService({ invoiceId: inv.id, amount: 15000, status: 'PENDING', reference: 'TRX-1', paymentMethod: 'BANK_TRANSFER' }, 'Admin');
  assert.equal(init.summary.state, 'PAYMENT_PENDING');
  assert.equal(init.summary.awaitingConfirmation, 15000);
  let row = await db(inv.id);
  assert.equal(row.status, 'SENT');
  assert.equal(Number(row.amountPaid), 0);
  assert.equal(init.payment.confirmedAt, null);

  // 2. payment is verified -> Advance Paid
  const conf = await confirmPaymentService(init.payment.id, { actorName: 'Accountant' });
  assert.deepEqual([conf.summary.state, conf.summary.paid, conf.summary.balance], ['ADVANCE_PAID', 15000, 35000]);
  row = await db(inv.id);
  assert.equal(row.status, 'PARTIALLY_PAID');
  assert.equal(Number(row.amountPaid), 15000);
  assert.ok(conf.payment.confirmedAt);
  assert.equal(conf.payment.confirmedByName, 'Accountant');
  assert.equal(conf.payment.reference, 'TRX-1');
  await assert.rejects(() => confirmPaymentService(init.payment.id), /already confirmed/i);

  // 3. remaining balance paid directly as received -> Fully Paid
  const rest = await recordPaymentService({ invoiceId: inv.id, amount: 35000, reference: 'TRX-2' }, 'Admin');
  assert.deepEqual([rest.summary.state, rest.summary.balance], ['FULLY_PAID', 0]);
  row = await db(inv.id);
  assert.equal(row.status, 'PAID');
  assert.equal(Number(row.amountPaid), 50000);
});

test('validation: over-payment, duplicate reference, failed payments, cancelled invoices', async () => {
  const inv = await makeInvoice();
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 50000.01 }), /exceeds the remaining balance/i);

  const a = await recordPaymentService({ invoiceId: inv.id, amount: 1000, reference: 'Ref-A' });
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 1000, reference: 'ref-a' }), /reference is already recorded/i);

  const pend = await recordPaymentService({ invoiceId: inv.id, amount: 2000, status: 'PENDING', reference: 'Ref-B' });
  const failed = await failPaymentService(pend.payment.id);
  assert.equal(failed.summary.awaitingConfirmation, 0);
  assert.equal(failed.summary.paid, 1000);
  await assert.rejects(() => confirmPaymentService(pend.payment.id), /failed payment cannot be confirmed/i);
  await assert.rejects(() => failPaymentService(a.payment.id), /confirmed payment cannot be marked as failed/i);
  // a failed attempt's reference may be reused
  await recordPaymentService({ invoiceId: inv.id, amount: 2000, reference: 'Ref-B' });

  await updateInvoiceStatus(inv.id, 'CANCELLED' as any);
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 10 }), /cancelled/i);
  await assert.rejects(() => recordPaymentService({ invoiceId: randomUuid(), amount: 10 }), /not found/i);
});
const randomUuid = () => '00000000-0000-4000-8000-000000000000';

test('editing the order total re-derives status from the payments (and keeps the payments)', async () => {
  const inv = await makeInvoice();
  await recordPaymentService({ invoiceId: inv.id, amount: 50000, reference: 'FULL' });
  assert.equal((await db(inv.id)).status, 'PAID');

  const edited: any = await updateInvoice(inv.id, {
    invoiceNumber: inv.invoiceNumber, customerId, issueDate: '2026-11-01', dueDate: '2026-11-15', status: 'PAID',
    items: [{ serviceName: 'Umzug', quantity: 1, unit: 'Pauschale', unitPrice: 60000, discount: 0, vatPercent: 0 }],
  });
  assert.equal(edited.success, true, edited.error);
  assert.equal(edited.data.status, 'PARTIALLY_PAID'); // total went up: no longer fully paid
  assert.equal(Number(edited.data.amountPaid), 50000);
  assert.equal(edited.data.payments.length, 1);
});

test('concurrent payments cannot over-collect or lose updates', async () => {
  const inv = await makeInvoice();
  const results = await Promise.allSettled(
    [1, 2, 3, 4, 5, 6].map((i) => recordPaymentService({ invoiceId: inv.id, amount: 10000, reference: `PAR-${i}` }))
  );
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 5);
  assert.equal(results.filter((r) => r.status === 'rejected').length, 1);
  const row = await db(inv.id);
  assert.equal(Number(row.amountPaid), 50000);
  assert.equal(row.status, 'PAID');
  assert.equal(row.payments.length, 5);
});

test('admin and customer views show identical numbers; customer view hides internal data', async () => {
  const inv = await makeInvoice();
  const p1 = await recordPaymentService({ invoiceId: inv.id, amount: 15000, reference: 'PUB-1', notes: 'internal: cash in office' }, 'Staff Member');
  const pend = await recordPaymentService({ invoiceId: inv.id, amount: 5000, status: 'PENDING', reference: 'PUB-2' });
  const bad = await recordPaymentService({ invoiceId: inv.id, amount: 1000, status: 'PENDING', reference: 'PUB-3' });
  await failPaymentService(bad.payment.id);

  const admin = (await getAdminPaymentView(inv.id))!;
  const token = await ensurePublicTokenService(inv.id);
  const pub = (await getPublicPaymentView(token))!;
  assert.deepEqual(pub.summary, admin.summary);
  assert.deepEqual([pub.summary.total, pub.summary.paid, pub.summary.balance, pub.summary.state], [50000, 15000, 35000, 'ADVANCE_PAID']);
  assert.equal(pub.invoiceNumber, admin.invoiceNumber);
  assert.equal(pub.summary.awaitingConfirmation, 5000);

  // admin sees every row; the customer sees no failed attempts and no internal fields
  assert.equal(admin.payments.length, 3);
  assert.equal(pub.payments.length, 2);
  const leaked = JSON.stringify(pub);
  for (const secret of ['internal: cash in office', 'Staff Member', p1.payment.id, inv.id]) assert.ok(!leaked.includes(secret), `leaked ${secret}`);
  assert.deepEqual(pub.payments.map((p) => p.reference).sort(), ['PUB-1', 'PUB-2']);

  // the rendered pages carry the same text
  const html = renderToStaticMarkup(React.createElement('div', null,
    React.createElement(PaymentSummaryCard, { summary: pub.summary }),
    React.createElement(PaymentHistoryTable, { rows: pub.payments, currency: pub.currency })));
  const text = html.replace(/ /g, ' ');
  assert.ok(text.includes('Advance Paid'));
  assert.ok(text.includes('50.000,00 €') && text.includes('15.000,00 €') && text.includes('35.000,00 €'));
  assert.ok(text.includes('PUB-1') && text.includes('Awaiting confirmation'));
  assert.ok(!text.includes('Fully Paid'));
});

test('customer link: unguessable, draft orders hidden, rotating invalidates the old link', async () => {
  const inv = await makeInvoice();
  const t1 = await ensurePublicTokenService(inv.id);
  assert.equal(await ensurePublicTokenService(inv.id), t1, 'stable until rotated');
  assert.ok((await getPublicPaymentView(t1))!.invoiceNumber === inv.invoiceNumber);
  assert.equal(await getPublicPaymentView('x'.repeat(40)), null);
  assert.equal(await getPublicPaymentView('short'), null);

  const t2 = await ensurePublicTokenService(inv.id, true);
  assert.notEqual(t1, t2);
  assert.equal(await getPublicPaymentView(t1), null);
  assert.ok(await getPublicPaymentView(t2));

  const draft = await makeInvoice({ status: 'DRAFT' });
  assert.equal(await getPublicPaymentView(draft.publicToken), null, 'unsent drafts are not public');
});

test('existing payment rows (no reference / confirmation) keep counting and are not altered', async () => {
  const inv = await makeInvoice();
  // shape of a row created before this feature: PAID, no reference, no confirmedAt
  const legacy = await prisma.payment.create({ data: { invoiceId: inv.id, amount: 20000, status: 'PAID', paymentMethod: 'CASH', notes: 'Bank Ref: #OLD-1' } });
  const view = (await getAdminPaymentView(inv.id))!;
  assert.deepEqual([view.summary.paid, view.summary.state], [20000, 'ADVANCE_PAID']);
  const after = await prisma.payment.findUniqueOrThrow({ where: { id: legacy.id } });
  assert.equal(after.reference, null);
  assert.equal(after.notes, 'Bank Ref: #OLD-1');
  // new payments on top of an old one still add up correctly
  const more = await recordPaymentService({ invoiceId: inv.id, amount: 30000, reference: 'NEW-1' });
  assert.deepEqual([more.summary.state, more.summary.paid], ['FULLY_PAID', 50000]);
});
