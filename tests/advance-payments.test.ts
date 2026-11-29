// Needs a migrated, disposable database: DB_URL=postgresql://... npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import prisma from '../lib/prisma';
import { createInvoice, updateInvoice, updateInvoiceStatus, deleteInvoice, getInvoice } from '../app/actions/invoices';
import { deleteCustomer } from '../app/actions/customers';
import { recordPaymentService, getAdminPaymentView } from '../lib/payment-service';
import { formValuesToDocumentData, formValuesToPayload, invoiceToFormValues } from '../lib/invoice';
import { buildLedger } from '../lib/ledger';
import BaseTemplate from '../components/document/BaseTemplate';

const uniq = Date.now().toString(36);
let customerId = '';
let n = 0;

before(async () => {
  customerId = (await prisma.customer.create({ data: { name: `Adv Kunde ${uniq}`, address: 'Str. 1', city: 'Berlin' } })).id;
});
after(async () => {
  await prisma.invoice.deleteMany({ where: { invoiceNumber: { startsWith: `ADV-${uniq}` } } });
  await prisma.customer.deleteMany({ where: { name: { contains: uniq } } });
  await prisma.$disconnect();
});

const item = (price: number) => [{ serviceName: 'Umzug', quantity: 1, unit: 'Pauschale', unitPrice: price, discount: 0, vatPercent: 0 }];
const body = (over: any = {}) => ({ invoiceNumber: `ADV-${uniq}-${++n}`, customerId, issueDate: '2026-11-01', dueDate: '2026-11-15', status: 'SENT', items: item(100000), ...over });
async function makeInvoice(over: any = {}) {
  const res: any = await createInvoice(body(over));
  assert.equal(res.success, true, res.error);
  return res.data as any;
}
const load = async (id: string) => ((await getInvoice(id)) as any).data;
const documentFor = async (id: string) => formValuesToDocumentData(invoiceToFormValues(await load(id)));
const printed = async (id: string) =>
  renderToStaticMarkup(React.createElement(BaseTemplate, { data: await documentFor(id) })).replace(/ /g, ' ');
const field = (html: string, id: string) => html.match(new RegExp(`data-testid="${id}">([^<]*)<`))?.[1];
const ledgerOf = async () => buildLedger(await prisma.invoice.findMany({ where: { customerId }, include: { payments: true } }))[0];

test('the requested scenario: 100 000 invoice, advances 30 000 then 20 000 -> balance 50 000 everywhere', async () => {
  const inv = await makeInvoice();
  assert.ok(!(await printed(inv.id)).includes('invoice-payments'), 'no payment block before any payment');

  await recordPaymentService({ invoiceId: inv.id, amount: 30000, paymentDate: '2026-10-20', paymentMethod: 'BANK_TRANSFER', reference: 'ADV-TRX-1' }, 'Admin');
  let html = await printed(inv.id);
  assert.equal(field(html, 'invoice-advance-total'), '-30.000,00 €');
  assert.equal(field(html, 'invoice-balance-due'), '70.000,00 €');
  assert.ok(html.includes('LESS: ADVANCE RECEIVED') && html.includes('BALANCE DUE'));
  assert.ok(html.includes('20.10.2026') && html.includes('Ref. ADV-TRX-1'));

  await recordPaymentService({ invoiceId: inv.id, amount: 20000, paymentDate: '2026-10-25', paymentMethod: 'CHEQUE', reference: 'CHQ-0042' }, 'Admin');
  html = await printed(inv.id);
  assert.equal(field(html, 'invoice-advance-total'), '-50.000,00 €');
  assert.equal(field(html, 'invoice-balance-due'), '50.000,00 €');
  for (const text of ['ADV-TRX-1', 'CHQ-0042', '20.10.2026', '25.10.2026', 'Scheck']) assert.ok(html.includes(text), text);
  // order of the payment summary on the document
  const at = ['SUBTOTAL', 'VAT', 'GESAMTBETRAG / TOTAL', 'LESS: ADVANCE RECEIVED', 'BALANCE DUE'].map((l) => html.lastIndexOf(l));
  assert.ok(at.every((p, i) => p >= 0 && (i === 0 || p > at[i - 1])), `order ${at}`);

  const view = (await getAdminPaymentView(inv.id))!;
  assert.deepEqual([view.summary.total, view.summary.paid, view.summary.balance, view.summary.state], [100000, 50000, 50000, 'ADVANCE_PAID']);
  const row = await load(inv.id);
  assert.deepEqual([row.status, Number(row.amountPaid)], ['PARTIALLY_PAID', 50000]);

  const ledger = await ledgerOf();
  assert.deepEqual([ledger.invoiced, ledger.received, ledger.closingBalance, ledger.outstandingTotal], [100000, 50000, 50000, 50000]);
  assert.deepEqual(ledger.entries.map((e) => [e.type, e.balance]), [['PAYMENT', -30000], ['PAYMENT', -50000], ['INVOICE', 50000]]);
  assert.equal(ledger.outstanding[0].balance, 50000);

  // reopen and save again from the editor payload: history is untouched and nothing is booked twice
  const before = (await load(inv.id)).payments;
  const again: any = await updateInvoice(inv.id, formValuesToPayload(invoiceToFormValues(await load(inv.id))));
  assert.equal(again.success, true, again.error);
  const afterEdit = (await load(inv.id)).payments;
  assert.deepEqual(afterEdit, before);
  assert.equal(afterEdit.length, 2);
});

test('a UPI payment can be stored', async () => {
  const inv = await makeInvoice();
  await recordPaymentService({ invoiceId: inv.id, amount: 5, paymentMethod: 'UPI', reference: `UPI-${uniq}` });
  assert.equal((await load(inv.id)).payments[0].paymentMethod, 'UPI');
});

test('limits: no overpayment, pending money reduces what can still be entered, max 2 decimals, no future date', async () => {
  const inv = await makeInvoice({ items: item(1000) });
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 1000.01 }), /exceeds the remaining balance/i);
  await recordPaymentService({ invoiceId: inv.id, amount: 800, status: 'PENDING', reference: 'P-800' });
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 300, status: 'PENDING', reference: 'P-300' }), /exceeds the remaining balance of 200\.00/i);
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 10.001 }), /2 decimal places/i);
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 10, paymentDate: '2099-01-01' }), /future/i);
  assert.equal((await load(inv.id)).payments.length, 1);
});

test('duplicates: same entry twice, concurrent double click, and one reference on two invoices', async () => {
  const inv = await makeInvoice();
  const cash = { invoiceId: inv.id, amount: 500, paymentDate: '2026-11-02', paymentMethod: 'CASH' as const };
  await recordPaymentService(cash);
  await assert.rejects(() => recordPaymentService(cash), (e: any) => e.code === 'POSSIBLE_DUPLICATE');
  await assert.rejects(() => recordPaymentService({ ...cash, reference: 'added-later' }), (e: any) => e.code === 'POSSIBLE_DUPLICATE');
  await recordPaymentService({ ...cash, confirmDuplicate: true }); // genuinely a second payment

  const burst = await Promise.allSettled([1, 2, 3, 4].map(() => recordPaymentService({ ...cash, amount: 777 })));
  assert.equal(burst.filter((r) => r.status === 'fulfilled').length, 1, 'only one of the simultaneous clicks is booked');

  await recordPaymentService({ invoiceId: inv.id, amount: 100, reference: `SHARED ${uniq}` });
  await assert.rejects(() => recordPaymentService({ invoiceId: inv.id, amount: 200, reference: `  shared   ${uniq} ` }), /already recorded for this invoice/i);
  const other = await makeInvoice();
  await assert.rejects(() => recordPaymentService({ invoiceId: other.id, amount: 100, reference: `shared ${uniq}` }), (e: any) => e.code === 'POSSIBLE_DUPLICATE' && e.message.includes(inv.invoiceNumber));
  await recordPaymentService({ invoiceId: other.id, amount: 100, reference: `shared ${uniq}`, confirmDuplicate: true });

  const third = await makeInvoice();
  const same = await Promise.allSettled([inv, third].map((i, k) => recordPaymentService({ invoiceId: i.id, amount: 11 + k, reference: `RACE ${uniq}` })));
  assert.equal(same.filter((r) => r.status === 'fulfilled').length, 1, 'one bank reference cannot be booked on two invoices at once');
});

test('invoice edits and deletes cannot damage recorded payments', async () => {
  const inv = await makeInvoice({ items: item(1000) });
  await recordPaymentService({ invoiceId: inv.id, amount: 600, reference: 'EDIT-1' });
  const edit = (over: any) => updateInvoice(inv.id, body({ invoiceNumber: inv.invoiceNumber, items: item(1000), ...over })) as Promise<any>;
  assert.match((await edit({ items: item(500) })).error, /lower than the 600\.00 already received/);
  const stranger = await prisma.customer.create({ data: { name: `Other ${uniq}`, address: 'Str. 2', city: 'Berlin' } });
  assert.match((await edit({ customerId: stranger.id })).error, /cannot be moved to another customer/);
  assert.match((await edit({ currency: 'USD' })).error, /currency cannot be changed/);
  assert.equal((await edit({ items: item(600) })).data.status, 'PAID');
  assert.equal((await load(inv.id)).payments.length, 1);

  assert.match(((await deleteInvoice(inv.id)) as any).error, /cannot be deleted/);
  assert.match(((await deleteCustomer(customerId)) as any).error, /cannot be deleted/);
  assert.equal((await load(inv.id)).payments.length, 1);
  const empty = await makeInvoice();
  assert.equal((await deleteInvoice(empty.id)).success, true, 'invoices without payments can still be deleted');
});

test('advances sent with the invoice form need a signed-in user; without one nothing is saved', async () => {
  const number = `ADV-${uniq}-anon`;
  const res: any = await createInvoice(body({ invoiceNumber: number, advancePayments: [{ amount: 10, paymentDate: '2026-11-01' }] }));
  assert.equal(res.success, false);
  assert.match(res.error, /signed in/);
  assert.equal(await prisma.invoice.count({ where: { invoiceNumber: number } }), 0);
});

test('legacy invoice stored as PAID without payment rows survives edits and is reported for review, not as received money', async () => {
  const inv = await makeInvoice({ items: item(105.08) });
  await prisma.invoice.update({ where: { id: inv.id }, data: { status: 'PAID' } }); // shape of the old records
  const saved: any = await updateInvoice(inv.id, formValuesToPayload(invoiceToFormValues(await load(inv.id))));
  assert.equal(saved.success, true, saved.error);
  assert.deepEqual([saved.data.status, Number(saved.data.amountPaid), saved.data.payments.length], ['PAID', 0, 0]);
  assert.equal(((await updateInvoiceStatus(inv.id, 'PAID' as any)) as any).data.status, 'PAID');
  assert.ok(!(await printed(inv.id)).includes('invoice-payments'), 'its printed document is unchanged');
  const ledger = await ledgerOf();
  assert.ok(ledger.needsReview.some((r) => r.invoiceId === inv.id));
  assert.ok(!ledger.entries.some((e) => e.invoiceId === inv.id) && !ledger.outstanding.some((o) => o.invoiceId === inv.id));
});

test('ledger rules: drafts and cancelled invoices, pending money, float safety', () => {
  const inv = (id: string, status: string, total: number, payments: any[] = []) => ({ id, invoiceNumber: id, status, currency: 'EUR', issueDate: '2026-01-10', dueDate: '2026-01-20', grandTotal: total, payments });
  const pay = (amount: number, status = 'PAID') => ({ amount, status, paymentDate: '2026-01-11', paymentMethod: 'CASH' });
  const [l] = buildLedger(
    [inv('A', 'PARTIALLY_PAID', 100, [pay(40), pay(10, 'PENDING'), pay(5, 'FAILED')]), inv('B', 'DRAFT', 999), inv('C', 'CANCELLED', 500), inv('D', 'SENT', 0.3, [pay(0.1)])],
    new Date('2026-01-30')
  );
  assert.deepEqual([l.invoiced, l.received, l.closingBalance, l.outstandingTotal, l.awaitingConfirmation], [100.3, 40.1, 60.2, 60.2, 10]);
  assert.equal(l.outstanding[0].daysOverdue, 10);
});

test('many payments are condensed on the printed page but still add up', async () => {
  const inv = await makeInvoice({ items: item(1000) });
  for (let i = 1; i <= 8; i++) await recordPaymentService({ invoiceId: inv.id, amount: 100, paymentDate: `2026-10-0${i}`, reference: `MANY-${i}` });
  const html = await printed(inv.id);
  assert.ok(html.includes('4 frühere Zahlungen / earlier payments'));
  assert.ok(html.includes('MANY-8') && !html.includes('MANY-1<'));
  assert.equal(field(html, 'invoice-advance-total'), '-800,00 €');
  assert.equal(field(html, 'invoice-balance-due'), '200,00 €');
});
