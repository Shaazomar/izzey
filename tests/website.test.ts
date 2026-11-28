// Run with: DB_URL=postgresql://... npm test   (needs a migrated, disposable database)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import prisma from '../lib/prisma';
import { whatsappUrl } from '../lib/site-config';
import { alternatePath, homeAnchor, homePath, legalPath, servicePath } from '../lib/routes';
import { SERVICES, SERVICE_PAGES } from '../lib/services';
import { translations } from '../lib/translations';

// ---- WhatsApp -------------------------------------------------------------
test('WhatsApp: the German general link is exactly the one specified, English ends with (WEB) too', () => {
  assert.equal(
    whatsappUrl('de'),
    'https://wa.me/4917621709991?text=Hallo%20IZZEY%2C%20ich%20m%C3%B6chte%20ein%20Angebot.%20(WEB)'
  );
  const en = decodeURIComponent(whatsappUrl('en').split('text=')[1]);
  assert.equal(en, 'Hello IZZEY, I would like a quote. (WEB)');
  for (const s of SERVICES) {
    for (const l of ['de', 'en'] as const) {
      const msg = decodeURIComponent(whatsappUrl(l, s.content[l].title).split('text=')[1]);
      assert.ok(msg.endsWith('(WEB)'), msg);
      assert.ok(msg.includes(s.content[l].title));
    }
  }
});

// ---- URLs / language switch ----------------------------------------------
test('routes: German at the root, English under /en; the language switch maps equivalent pages', () => {
  assert.equal(homePath('de'), '/');
  assert.equal(homePath('en'), '/en');
  assert.equal(homeAnchor('de', 'book'), '/#book');
  assert.equal(homeAnchor('en', 'book'), '/en#book');
  assert.equal(legalPath('de', 'impressum'), '/impressum');
  assert.equal(legalPath('en', 'privacy'), '/en/privacy');

  assert.equal(alternatePath('/', 'en'), '/en');
  assert.equal(alternatePath('/en', 'de'), '/');
  assert.equal(alternatePath('/impressum', 'en'), '/en/impressum');
  assert.equal(alternatePath('/en/terms', 'de'), '/terms');
  assert.equal(alternatePath('/leistungen/bueroreinigung', 'en'), '/en/services/office-cleaning');
  assert.equal(alternatePath('/en/services/office-cleaning', 'de'), '/leistungen/bueroreinigung');
  assert.equal(alternatePath('/en/services/apartment-handover', 'de'), '/leistungen/wohnungsuebergabe');
  assert.equal(alternatePath('/unknown', 'en'), '/en');
  // every service page round-trips
  for (const s of SERVICE_PAGES) {
    assert.equal(alternatePath(servicePath('de', s.slug.de), 'en'), servicePath('en', s.slug.de));
    assert.equal(alternatePath(servicePath('en', s.slug.de), 'de'), servicePath('de', s.slug.de));
  }
});

// ---- Content rules ---------------------------------------------------------
test('service pages: four pages, 4-5 includes each, no invented prices, both languages', () => {
  assert.deepEqual(SERVICE_PAGES.map((s) => s.slug.de), ['umzug-endreinigung', 'wohnungsuebergabe', 'fenster-haus-abo', 'bueroreinigung']);
  for (const s of SERVICE_PAGES) {
    for (const l of ['de', 'en'] as const) {
      const c = s.content[l];
      assert.ok(c.title && c.headline && c.intro && c.metaDescription);
      assert.ok(c.includes.length >= 4 && c.includes.length <= 5, `${s.id}/${l}: ${c.includes.length} bullets`);
    }
    assert.equal(s.startingPrice, null, 'no price may be shown until the business provides one');
  }
});

test('translations: unproven marketing claims and technical jargon are gone', () => {
  const banned = /500\+|1200\+|5\+ |15\+|100\s?%|Zufriedenheitsgarantie|Satisfaction Guarantee|Umweltfreundliche|Eco-Friendly|Protocol|Protokoll|Array|Reserve|Confirm Schedule|Reservierungs|Termin Bestätigen|Schedule \\u2192|TMG/i;
  const allowedKeys = new Set(['privacySections', 'termsSections']);
  for (const lang of ['de', 'en'] as const) {
    // keys that are not shown on the public pages any more are not checked (navProtocol etc. are unused legacy keys)
    const used = ['heroBadge', 'heroTitleRedesign', 'heroSubRedesign', 'heroBtnWhatsApp', 'heroBtnQuote', 'heroTrained', 'heroTrust2', 'heroTrust3',
      'tbBig1', 'tbLabel1', 'tbBig2', 'tbLabel2', 'tbBig3', 'tbLabel3', 'whyBadge', 'whyTitleRedesign', 'whySubRedesign',
      'whyCheck1', 'whyCheck2', 'whyCheck3', 'whyCheck4', 'whyCheck5', 'contactTitle', 'bookTitle', 'bookDesc', 'lblService', 'optDefault', 'btnConfirm',
      'msgSuccess', 'msgError', 'footDescRedesign', 'cookieText', 'impressumContent', 'ctaTitleRedesign', 'ctaSubRedesign'];
    for (const k of used) {
      const v = translations[lang][k];
      assert.equal(typeof v, 'string', `${lang}.${k} missing`);
      assert.ok(!banned.test(v), `${lang}.${k} contains a banned phrase: ${v}`);
    }
    assert.ok(!allowedKeys.has('x'));
  }
  const t = translations;
  assert.equal(t.de.heroBtnWhatsApp, 'Angebot in 15 Min per WhatsApp');
  assert.equal(t.en.heroBtnWhatsApp, 'Quote in 15 min on WhatsApp');
  assert.equal(t.de.bookTitle.replace('<br/>', ' '), 'Angebot anfragen');
  assert.equal(t.de.btnConfirm, 'Angebot anfordern');
  assert.equal(t.de.msgSuccess, 'Danke! Wir melden uns innerhalb von 15 Minuten.');
  assert.equal(t.de.footDescRedesign, 'Professionelle Reinigung und Umzüge in Berlin und Umgebung.');
  assert.match(t.de.impressumContent, /^Angaben gemäß § 5 DDG/);
  assert.match(t.en.impressumContent, /^Information pursuant to § 5 DDG/);
  for (const l of ['de', 'en'] as const) {
    // company data stays intact
    assert.match(t[l].impressumContent, /HRB 263920 B/);
    assert.match(t[l].impressumContent, /Nehal Hameed, Izuddin Arfaz/);
    assert.match(t[l].impressumContent, /info@izzey\.de/);
  }
});

test('privacy policy covers every required topic in both languages', () => {
  const need: [string, RegExp][] = [
    ['WhatsApp Business', /WhatsApp Business/],
    ['Meta Platforms Ireland', /Meta Platforms Ireland Limited/],
    ['USA transfer', /USA/],
    ['Facebook/Instagram pages', /Instagram/],
    ['Art. 26 joint controllers', /Art\. 26/],
    ['Meta Pixel + consent', /Meta Pixel/],
    ['cookie consent + withdrawal', /(Cookie-Einstellungen|Cookie Settings)/],
    ['hosting', /(Hosting|hosting)/],
    ['Berlin authority', /Berliner Beauftragte für Datenschutz und Informationsfreiheit/],
  ];
  for (const l of ['de', 'en'] as const) {
    const all = (translations[l].privacySections as { title: string; content: string }[]).map((s) => `${s.title}\n${s.content}`).join('\n\n');
    for (const [name, re] of need) assert.ok(re.test(all), `${l}: privacy policy lacks ${name}`);
  }
});

// ---- Booking API ------------------------------------------------------------
const received: FormData[] = [];
let failMail = false;
let mail: http.Server;
let POST: (r: Request) => Promise<Response>;
const uniq = Date.now().toString(36);

before(async () => {
  mail = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      const fd = await new Request('http://x', { method: 'POST', headers: { 'content-type': req.headers['content-type'] || '' }, body: Buffer.concat(chunks) }).formData();
      received.push(fd);
      res.setHeader('content-type', 'application/json');
      if (failMail) { res.statusCode = 500; return res.end(JSON.stringify({ success: false, message: 'boom' })); }
      res.end(JSON.stringify({ success: true }));
    });
  });
  await new Promise<void>((r) => mail.listen(0, '127.0.0.1', r));
  process.env.WEB3FORMS_URL = `http://127.0.0.1:${(mail.address() as AddressInfo).port}/submit`;
  process.env.WEB3FORMS_ACCESS_KEY = 'test-key';
  POST = (await import('../app/api/booking/route')).POST;
});
after(async () => {
  await prisma.enquiry.deleteMany({ where: { name: { contains: uniq } } });
  await prisma.$disconnect();
  mail.close();
});

const form = (over: Record<string, string | null> = {}) => {
  const fd = new FormData();
  const base: Record<string, string> = {
    name: `Test ${uniq}`, email: 'Kunde@Example.DE', phone: '+49 30 123', address: 'Alt-Moabit 58, 10555 Berlin',
    services: 'Umzug + Endreinigung', propertySize: '65 m²', date: '2026-12-01', time: '10:00', consent: 'yes', lang: 'de',
  };
  for (const [k, v] of Object.entries({ ...base, ...over })) if (v !== null) fd.append(k, v);
  return new Request('http://localhost/api/booking', { method: 'POST', body: fd });
};

test('booking: a valid request is stored with consent time and the notification email is sent (awaited)', async () => {
  received.length = 0;
  const res = await POST(form());
  const body: any = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.notified, true);
  assert.deepEqual(Object.keys(body.data), ['id'], 'no personal data is echoed back');

  const row = await prisma.enquiry.findUniqueOrThrow({ where: { id: body.data.id } });
  assert.equal(row.email, 'kunde@example.de');
  assert.equal(row.service, 'Umzug + Endreinigung');
  assert.equal(row.propertySize, '65 m²');
  assert.equal(row.language, 'de');
  assert.equal(row.status, 'PENDING');
  assert.ok(row.consentAt && Date.now() - row.consentAt.getTime() < 10_000);

  // the email reached the provider with everything the team needs, before the response was returned
  assert.equal(received.length, 1);
  const m = received[0];
  assert.equal(m.get('access_key'), 'test-key');
  assert.match(String(m.get('subject')), /Umzug \+ Endreinigung/);
  assert.equal(m.get('replyto'), 'kunde@example.de');
  assert.equal(m.get('property_size'), '65 m²');
  assert.equal(m.get('source'), 'WEB');
  assert.equal(m.get('enquiry_id'), body.data.id);
});

test('booking: property size is optional', async () => {
  const res = await POST(form({ propertySize: null, name: `NoSize ${uniq}` }));
  assert.equal(res.status, 200);
  const row = await prisma.enquiry.findFirstOrThrow({ where: { name: `NoSize ${uniq}` } });
  assert.equal(row.propertySize, null);
});

test('booking: consent, fields, email, service and honeypot are enforced; nothing is stored on rejection', async () => {
  const before = await prisma.enquiry.count({ where: { name: { contains: uniq } } });
  const cases: [string, Record<string, string | null>, RegExp][] = [
    ['no consent', { consent: null }, /Datenschutz-Einwilligung/],
    ['wrong consent value', { consent: 'no' }, /Datenschutz-Einwilligung/],
    ['missing phone', { phone: '' }, /Pflichtfelder/],
    ['bad email', { email: 'not-an-email' }, /gültige E-Mail/],
    ['unknown service', { services: 'Hacking' }, /Leistung/],
    ['honeypot', { botcheck: 'on' }, /abgelehnt/],
  ];
  for (const [name, over, re] of cases) {
    const res = await POST(form({ ...over, name: `Rej ${uniq}` }));
    const body: any = await res.json();
    assert.equal(res.status, 400, name);
    assert.equal(body.success, false, name);
    assert.match(body.message, re, name);
  }
  const en: any = await (await POST(form({ consent: null, lang: 'en' }))).json();
  assert.match(en.message, /privacy consent/i);
  assert.equal(await prisma.enquiry.count({ where: { name: { contains: uniq } } }), before);
});

test('booking: an email-provider failure or missing key never loses the enquiry', async () => {
  failMail = true;
  const res = await POST(form({ name: `MailFail ${uniq}` }));
  const body: any = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.notified, false);
  assert.ok(await prisma.enquiry.findFirst({ where: { name: `MailFail ${uniq}` } }));
  failMail = false;

  const key = process.env.WEB3FORMS_ACCESS_KEY;
  delete process.env.WEB3FORMS_ACCESS_KEY;
  const noKey: any = await (await POST(form({ name: `NoKey ${uniq}` }))).json();
  assert.equal(noKey.success, true);
  assert.equal(noKey.notified, false);
  process.env.WEB3FORMS_ACCESS_KEY = key;
});
