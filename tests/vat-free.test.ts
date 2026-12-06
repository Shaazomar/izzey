// Run with: DB_URL=postgresql://... npm test   (needs a migrated, disposable database)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import prisma from '../lib/prisma';
import { createInvoice, updateInvoice, getInvoice } from '../app/actions/invoices';
import { calcInvoiceTotals, formValuesToDocumentData, formValuesToPayload, invoiceToFormValues, isVatFree, VAT_NOTE_SUGGESTIONS } from '../lib/invoice';
import BaseTemplate from '../components/document/BaseTemplate';

const uniq = Date.now().toString(36);
let customerId = '';
let n = 0;

before(async () => {
  customerId = (await prisma.customer.create({ data: { name: `VatFree ${uniq}`, email: `vf-${uniq}@x.de`, address: 'Str. 1', city: 'Berlin' } })).id;
});
after(async () => {
  await prisma.invoice.deleteMany({ where: { invoiceNumber: { startsWith: `VF-${uniq}` } } });
  await prisma.customer.deleteMany({ where: { id: customerId } });
  await prisma.$disconnect();
});

const item = (over: any = {}) => ({ serviceName: 'Reinigung', description: '', quantity: 2, unit: 'Std.', unitPrice: 50, discount: 0, vatPercent: 19, ...over });
const base = (over: any = {}) => ({
  invoiceNumber: `VF-${uniq}-${++n}`, customerId, issueDate: '2026-12-01', dueDate: '2026-12-15', status: 'SENT',
  items: [item()], ...over,
});
const html = (data: any) => renderToStaticMarkup(React.createElement(BaseTemplate, { data })).replace(/ /g, ' ');

test('isVatFree: needs lines and every line at 0%', () => {
  assert.equal(isVatFree([]), false);
  assert.equal(isVatFree([{ vatPercent: 0 }, { vatPercent: '0' as any }]), true);
  assert.equal(isVatFree([{ vatPercent: 0 }, { vatPercent: 7 }]), false);
});

test('totals without VAT: no VAT amount, total equals net (discounts still apply)', () => {
  const t = calcInvoiceTotals([item({ vatPercent: 0 }), item({ vatPercent: 0, unitPrice: 80, discount: 10 })]);
  assert.equal(t.vat, 0);
  assert.equal(t.netTotal, 100 + 144);
  assert.equal(t.grandTotal, t.netTotal);
});

test('an invoice without VAT is saved, reloaded and keeps its legal note', async () => {
  const res: any = await createInvoice(base({ items: [item({ vatPercent: 0 }), item({ vatPercent: 0, unitPrice: 10 })], vatNote: VAT_NOTE_SUGGESTIONS.de }));
  assert.equal(res.success, true, res.error);
  const row = await prisma.invoice.findUniqueOrThrow({ where: { id: res.data.id } });
  assert.equal(Number(row.vatAmount), 0);
  assert.equal(Number(row.grandTotal), Number(row.subtotal));
  assert.equal(Number(row.grandTotal), 120);
  assert.equal(row.vatNote, VAT_NOTE_SUGGESTIONS.de);

  // the editor reloads it in "without VAT" mode and the printed document says so
  const saved: any = (await getInvoice(res.data.id)).data;
  const form = invoiceToFormValues(JSON.parse(JSON.stringify(saved)));
  assert.equal(isVatFree(form.items), true);
  assert.equal(form.vatNote, VAT_NOTE_SUGGESTIONS.de);
  const out = html(formValuesToDocumentData(form));
  assert.ok(out.includes('nicht erhoben'), 'prints "VAT not charged"');
  assert.ok(out.includes(VAT_NOTE_SUGGESTIONS.de), 'prints the legal reason');
  assert.ok(!out.includes('MEHRWERTSTEUER'), 'no 0% VAT line');
  assert.ok(out.includes('120,00 €'));
});

test('switching VAT back on removes the note and charges VAT again', async () => {
  const created: any = await createInvoice(base({ items: [item({ vatPercent: 0 })], vatNote: 'Grund' }));
  const id = created.data.id;
  const form = invoiceToFormValues(JSON.parse(JSON.stringify((await getInvoice(id)).data)));
  form.items = form.items.map((i) => ({ ...i, vatPercent: 19 })); // what the editor does when the switch is turned off
  const payload = formValuesToPayload(form);
  assert.equal(payload.vatNote, null, 'a note is only stored while the invoice has no VAT');
  const upd: any = await updateInvoice(id, { ...payload, expectedUpdatedAt: created.data.updatedAt });
  assert.equal(upd.success, true, upd.error);
  const row = await prisma.invoice.findUniqueOrThrow({ where: { id } });
  assert.equal(row.vatNote, null);
  assert.equal(Number(row.vatAmount), 19);
  assert.equal(Number(row.grandTotal), 119);
  const out = html(formValuesToDocumentData(invoiceToFormValues(JSON.parse(JSON.stringify((await getInvoice(id)).data)))));
  assert.ok(out.includes('MEHRWERTSTEUER') && !out.includes('nicht erhoben'));
});

test('mixed rates (19% and 7%) still print VAT and never a note', async () => {
  const form = invoiceToFormValues({ invoiceNumber: 'X', customerId, customer: { name: 'A' }, issueDate: '2026-12-01', dueDate: '2026-12-15', vatNote: 'stale', items: [item(), item({ vatPercent: 7 })] });
  assert.equal(isVatFree(form.items), false);
  assert.equal(formValuesToPayload(form).vatNote, null);
  const out = html(formValuesToDocumentData(form));
  assert.ok(!out.includes('stale') && !out.includes('nicht erhoben'));
});

test('existing invoices (no note, normal VAT) are unchanged', async () => {
  const legacy = await prisma.invoice.create({
    data: { invoiceNumber: `VF-${uniq}-old`, customerId, issueDate: new Date('2026-01-05'), dueDate: new Date('2026-01-19'), subtotal: 100, vatAmount: 19, grandTotal: 119, items: { create: [{ serviceName: 'Alt', quantity: 1, unit: 'Std.', unitPrice: 100, vatPercent: 19, total: 100 }] } },
  });
  assert.equal(legacy.vatNote, null);
  const form = invoiceToFormValues(JSON.parse(JSON.stringify((await getInvoice(legacy.id)).data)));
  assert.equal(isVatFree(form.items), false);
  assert.equal(form.vatNote, '');
});
