import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erpAccess } from '../lib/erp-access';

test('signed-out visitors are sent to login for every ERP page except the login page itself', () => {
  for (const p of ['/erp', '/erp/invoices', '/erp/invoices/abc/preview', '/erp/payments', '/erp/customers', '/erp/a.b']) {
    assert.equal(erpAccess(p, null), 'login', p);
  }
  assert.equal(erpAccess('/erp/login', null), 'allow');
});

test('invoice and payment pages are limited to billing roles', () => {
  for (const role of ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']) assert.equal(erpAccess('/erp/invoices/x', { role }), 'allow', role);
  for (const p of ['/erp/invoices', '/erp/payments', '/erp/invoices/x/preview']) {
    assert.equal(erpAccess(p, { role: 'EMPLOYEE' }), 'forbidden', p);
  }
  assert.equal(erpAccess('/erp/jobs', { role: 'EMPLOYEE' }), 'allow');
});

test('public website paths are unaffected', () => {
  for (const p of ['/', '/en', '/impressum', '/erpanything']) assert.equal(erpAccess(p, null), 'allow', p);
});
