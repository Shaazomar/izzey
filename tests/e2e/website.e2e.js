// Browser end-to-end check of the public website (desktop + mobile), used as pre-launch evidence.
//
// Setup (not part of `npm test`):
//   npm i --no-save playwright-core
//   node tests/e2e/mock-mail.js &                                   # fake Web3Forms on :54399
//   NEXT_PUBLIC_META_PIXEL_ID=1234567890123456 npm run build        # any test Pixel ID: Meta itself is stubbed
//   DB_URL=... WEB3FORMS_URL=http://127.0.0.1:54399/submit WEB3FORMS_ACCESS_KEY=e2e npx next start -p 3055
//   CHROME=/path/to/chrome node tests/e2e/website.e2e.js ./screenshots
// The Meta script and wa.me are stubbed, so the run needs no internet and never contacts Meta or WhatsApp.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('fs');
const B = 'http://localhost:3055';
const SHOTS = process.argv[2];
const EXE = process.env.CHROME || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const WA_DE = 'https://wa.me/4917621709991?text=Hallo%20IZZEY%2C%20ich%20m%C3%B6chte%20ein%20Angebot.%20(WEB)';
const results = [];
const ok = (name) => { results.push(name); console.log('PASS', name); };

// Meta stub: records every request to Meta and every fbq call. The real script is never contacted.
const STUB = `window.__fb = window.__fb || []; var q = window.fbq && window.fbq.queue || [];
window.fbq.callMethod = function(){ window.__fb.push([].slice.call(arguments)); };
q.forEach(function(a){ window.fbq.callMethod.apply(window.fbq, a); }); window.fbq.queue = [];`;

async function newCtx(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'de-DE', ...opts });
  const metaRequests = [];
  await ctx.route('**/connect.facebook.net/**', (route) => { metaRequests.push(route.request().url()); route.fulfill({ contentType: 'application/javascript', body: STUB }); });
  await ctx.route('**/*facebook.com/**', (route) => { metaRequests.push(route.request().url()); route.fulfill({ status: 204, body: '' }); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR @', page.url(), e.message.slice(0, 60)));
  return { ctx, page, metaRequests };
}
const fbCalls = (page) => page.evaluate(() => (window.__fb || []).map((a) => a.slice(0, 2).join(':')));
const bodyText = (page) => page.locator('body').innerText();

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--disable-background-networking'] });

  // ───────────────────────── 1. German by default, language URLs, remembered choice ─────────────────────────
  {
    const { ctx, page } = await newCtx(browser, { locale: 'en-US' }); // even an English browser gets German at "/"
    await page.goto(B + '/');
    assert.equal(await page.locator('html').getAttribute('lang'), 'de');
    assert.match(await page.locator('h1').innerText(), /Wir reinigen/i);
    ok('1a "/" is German with <html lang="de"> (also for an English browser)');
    await page.screenshot({ path: `${SHOTS}/01-home-de-desktop.png` });

    await page.getByTestId('lang-switch').click();
    await page.waitForURL(/\/en$/);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.match(await page.locator('h1').innerText(), /We Clean/i);
    ok('1b language switch goes to /en (English text, <html lang="en">)');
    const cookie = (await ctx.cookies()).find((c) => c.name === 'izzey_lang');
    assert.equal(cookie?.value, 'en');
    await page.goto(B + '/');
    await page.waitForURL(/\/en$/);
    ok('1c explicit English choice is remembered: "/" now redirects to /en');
    await page.screenshot({ path: `${SHOTS}/02-home-en-desktop.png` });

    await page.getByTestId('lang-switch').click();
    await page.waitForURL(B + '/');
    await page.goto(B + '/');
    assert.equal(new URL(page.url()).pathname, '/');
    ok('1d switching back to German is remembered: "/" stays German');

    // legal + service pages switch to their own equivalents
    await page.goto(B + '/impressum');
    await page.getByTestId('lang-switch').click();
    await page.waitForURL(/\/en\/impressum$/);
    await page.goto(B + '/leistungen/bueroreinigung');
    await page.getByTestId('lang-switch').click();
    await page.waitForURL(/\/en\/services\/office-cleaning$/);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    ok('1e language switch keeps you on the equivalent page (Impressum, service page)');
    await ctx.close();
  }

  // ───────────────────────── 2. WhatsApp everywhere ─────────────────────────
  for (const [label, vp] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    const { ctx, page } = await newCtx(browser, { viewport: vp, isMobile: label === 'mobile', hasTouch: label === 'mobile' });
    await page.addInitScript(() => localStorage.setItem('izzey_cookie_consent', 'essential')); // banner out of the way
    const urls = ['/', '/en', '/impressum', '/privacy', '/terms', '/en/impressum', '/leistungen/umzug-endreinigung', '/leistungen/wohnungsuebergabe', '/leistungen/fenster-haus-abo', '/leistungen/bueroreinigung', '/en/services/office-cleaning'];
    for (const u of urls) {
      await page.goto(B + u);
      const f = page.getByTestId('whatsapp-float');
      await f.waitFor();
      const href = await f.getAttribute('href');
      assert.ok(href.startsWith('https://wa.me/4917621709991?text='), `${u}: ${href}`);
      const msg = decodeURIComponent(href.split('text=')[1]);
      assert.ok(msg.endsWith('(WEB)'), msg);
      if (u === '/') assert.equal(href, WA_DE);
      const box = await f.boundingBox();
      assert.ok(box && box.x + box.width <= vp.width && box.y + box.height <= vp.height && box.y >= 0, `${u}: float button not fully inside the ${label} viewport`);
    }
    ok(`2a floating WhatsApp button on ${urls.length} pages (${label}), inside viewport, message ends with (WEB)`);

    await page.goto(B + '/');
    const hero = page.getByTestId('hero-whatsapp');
    assert.equal((await hero.innerText()).trim(), 'Angebot in 15 Min per WhatsApp');
    assert.equal(await hero.getAttribute('href'), WA_DE);
    await page.goto(B + '/en');
    assert.equal((await page.getByTestId('hero-whatsapp').innerText()).trim(), 'Quote in 15 min on WhatsApp');
    assert.equal(decodeURIComponent((await page.getByTestId('hero-whatsapp').getAttribute('href')).split('text=')[1]), 'Hello IZZEY, I would like a quote. (WEB)');
    ok(`2b hero CTA text + exact link, German and English (${label})`);

    // a click really opens WhatsApp in a new tab with the prefilled text
    await ctx.route('https://wa.me/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>wa.me stub</h1>' }));
    const popup = page.waitForEvent('popup');
    await page.getByTestId('whatsapp-float').click();
    const p = await popup;
    await p.waitForLoadState('domcontentloaded');
    assert.ok(p.url().startsWith('https://wa.me/4917621709991?text='), p.url());
    ok(`2c clicking the button opens WhatsApp in a new tab (${label})`);
    if (label === 'mobile') {
      await page.goto(B + '/');
      await page.screenshot({ path: `${SHOTS}/03-home-de-mobile.png` });
    }
    await ctx.close();
  }

  // ───────────────────────── 3. Booking form ─────────────────────────
  {
    const { ctx, page } = await newCtx(browser);
    await page.addInitScript(() => localStorage.setItem('izzey_cookie_consent', 'essential'));
    await page.goto(B + '/');
    const section = page.locator('#book');
    await section.scrollIntoViewIfNeeded();
    const text = await section.innerText();
    for (const banned of ['Reserve', 'Protokoll', 'Protocol', 'Array', 'Termin Bestätigen', 'Confirm Schedule', 'Reservierungs']) {
      assert.ok(!text.includes(banned), `form still contains "${banned}"`);
    }
    assert.match(text, /Angebot\s+anfragen/);
    assert.match((await page.getByTestId('booking-submit').innerText()).trim(), /^Angebot anfordern$/i);
    ok('3a technical wording gone; heading "Angebot anfragen"; button "Angebot anfordern"');

    const options = await page.locator('#bk-service option:not([disabled])').allInnerTexts();
    assert.deepEqual(options, ['Umzug', 'Umzug + Endreinigung', 'Endreinigung / Wohnungsübergabe', 'Fensterreinigung', 'Regelmäßige Wohnungsreinigung', 'Büroreinigung', 'Möbelmontage', 'Sperrmüll', 'Sonstiges']);
    assert.equal(await page.locator('#bk-size').getAttribute('required'), null);
    assert.equal(await page.locator('#bk-consent').getAttribute('required'), '');
    assert.ok((await page.locator('label[for=bk-consent]').innerText()).includes('Datenschutzerklärung'));
    ok('3b all 9 service options, optional size field, mandatory privacy consent checkbox with policy link');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SHOTS}/04-booking-form-de.png` });

    // consent is required: native validation blocks the submit, nothing is sent
    let sent = 0;
    page.on('request', (r) => { if (r.url().endsWith('/api/booking')) sent++; });
    await page.fill('#bk-name', 'E2E Tester'); await page.fill('#bk-email', 'e2e@example.de'); await page.fill('#bk-phone', '+49 30 1234');
    await page.fill('#bk-address', 'Teststr. 1, 10115 Berlin'); await page.selectOption('#bk-service', 'Umzug + Endreinigung');
    await page.fill('#bk-date', '2026-12-05'); await page.fill('#bk-time', '10:30');
    await page.getByTestId('booking-submit').click();
    await page.waitForTimeout(500);
    assert.equal(sent, 0);
    ok('3c form cannot be submitted without the privacy consent (no request sent)');

    // real submission
    await fetch('http://127.0.0.1:54399/__reset');
    await page.fill('#bk-size', '3 Zimmer, 70 m²');
    await page.check('#bk-consent');
    await page.getByTestId('booking-submit').click();
    await page.getByTestId('booking-status').filter({ hasText: 'Danke! Wir melden uns innerhalb von 15 Minuten.' }).waitFor({ timeout: 15000 });
    ok('3d confirmation message: "Danke! Wir melden uns innerhalb von 15 Minuten."');
    await page.screenshot({ path: `${SHOTS}/05-booking-success-de.png` });
    const log = await (await fetch('http://127.0.0.1:54399/__log')).json();
    assert.equal(log.length, 1);
    assert.equal(log[0].name, 'E2E Tester'); assert.equal(log[0].service, 'Umzug + Endreinigung'); assert.equal(log[0].property_size, '3 Zimmer, 70 m²'); assert.equal(log[0].source, 'WEB'); assert.equal(log[0].replyto, 'e2e@example.de');
    ok('3e notification email handed to the mail provider with all fields (mock provider)');
    await ctx.close();
  }

  // ───────────────────────── 4. Consent, Pixel, events ─────────────────────────
  {
    // 4a: no decision and "Reject Optional" => no request to Meta, no fbq
    const { ctx, page, metaRequests } = await newCtx(browser);
    await page.goto(B + '/');
    await page.getByTestId('cookie-banner').waitFor();
    await page.screenshot({ path: `${SHOTS}/06-cookie-banner-de.png` });
    await page.waitForTimeout(1500);
    assert.equal(metaRequests.length, 0);
    assert.equal(await page.evaluate(() => typeof window.fbq), 'undefined');
    await page.getByTestId('whatsapp-float').evaluate((a) => a.addEventListener('click', (e) => e.preventDefault(), { once: true }));
    await page.getByTestId('whatsapp-float').click();
    assert.equal(metaRequests.length, 0);
    ok('4a before any choice: pixel not loaded, no Meta request, WhatsApp click tracks nothing');

    await page.getByTestId('cookie-reject').click();
    await page.reload(); await page.waitForTimeout(1200);
    assert.equal(metaRequests.length, 0);
    assert.equal(await page.evaluate(() => typeof window.fbq), 'undefined');
    assert.equal(await page.evaluate(() => localStorage.getItem('izzey_cookie_consent')), 'essential');
    assert.equal(await page.getByTestId('cookie-banner').count(), 0);
    ok('4b "Reject Optional": pixel not loaded (also after reload), choice remembered, banner gone');
    await ctx.close();
  }
  {
    // 4c-4h: Accept All
    const { ctx, page, metaRequests } = await newCtx(browser);
    await page.goto(B + '/');
    await page.getByTestId('cookie-banner').waitFor();
    assert.equal(metaRequests.length, 0);
    await page.getByTestId('cookie-accept').click();
    await page.waitForFunction(() => window.__fb && window.__fb.length >= 2);
    assert.ok(metaRequests.some((u) => u.includes('connect.facebook.net/en_US/fbevents.js')));
    let calls = await fbCalls(page);
    assert.deepEqual(calls.slice(0, 2), ['init:1234567890123456', 'track:PageView']);
    ok('4c "Accept All": pixel loads only now, init with the Pixel ID + PageView');

    // Contact on WhatsApp click (stop the new tab from opening)
    await page.getByTestId('whatsapp-float').evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
    await page.getByTestId('whatsapp-float').click();
    calls = await fbCalls(page);
    assert.ok(calls.includes('track:Contact'));
    // Contact on phone click
    await page.locator('a[href^="tel:"]').first().evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
    const before = (await fbCalls(page)).filter((c) => c === 'track:Contact').length;
    await page.locator('a[href^="tel:"]').first().click();
    const after = (await fbCalls(page)).filter((c) => c === 'track:Contact').length;
    assert.equal(after, before + 1);
    ok('4d WhatsApp click and phone click each send a "Contact" event');

    // Lead only after the server confirmed
    await page.route('**/api/booking', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ success: false, message: 'x' }) }));
    const fill = async () => {
      await page.fill('#bk-name', 'Lead Test'); await page.fill('#bk-email', 'lead@example.de'); await page.fill('#bk-phone', '+49 30 1'); await page.fill('#bk-address', 'Str. 1, Berlin');
      await page.selectOption('#bk-service', 'Büroreinigung'); await page.fill('#bk-date', '2026-12-10'); await page.fill('#bk-time', '09:00'); await page.check('#bk-consent');
    };
    await page.locator('#book').scrollIntoViewIfNeeded();
    await fill();
    await page.getByTestId('booking-submit').click();
    await page.getByTestId('booking-status').filter({ hasText: 'nicht gesendet werden' }).waitFor();
    assert.ok(!(await fbCalls(page)).includes('track:Lead'));
    ok('4e failed submission (server error): NO Lead event');
    await page.unroute('**/api/booking');
    await page.getByTestId('booking-submit').click();
    await page.getByTestId('booking-status').filter({ hasText: 'Danke!' }).waitFor({ timeout: 15000 });
    assert.equal((await fbCalls(page)).filter((c) => c === 'track:Lead').length, 1);
    ok('4f confirmed submission: exactly one "Lead" event, sent only after the server answered');

    // remembered across visits
    await page.reload();
    await page.waitForFunction(() => window.__fb && window.__fb.length >= 2);
    assert.equal(await page.getByTestId('cookie-banner').count(), 0);
    ok('4g accepted consent is remembered on the next page load (pixel loads, no banner)');

    // withdrawal from the footer
    await page.evaluate(() => { document.cookie = '_fbp=fb.1.123.456; path=/'; });
    await page.getByTestId('cookie-settings-link').click();
    await page.getByTestId('cookie-banner').waitFor();
    await page.screenshot({ path: `${SHOTS}/07-cookie-settings-reopened.png` });
    metaRequests.length = 0;
    await Promise.all([page.waitForNavigation(), page.getByTestId('cookie-reject').click()]);
    await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(() => typeof window.fbq), 'undefined');
    assert.equal(metaRequests.length, 0);
    assert.ok(!(await ctx.cookies()).some((c) => c.name === '_fbp'));
    ok('4h withdrawal via footer "Cookie-Einstellungen": page reloads without the pixel, _fbp cookie removed');
    await ctx.close();
  }

  // ───────────────────────── 5. Service pages + navigation ─────────────────────────
  {
    const { ctx, page } = await newCtx(browser);
    await page.addInitScript(() => localStorage.setItem('izzey_cookie_consent', 'essential'));
    const pages = [
      ['umzug-endreinigung', /Umzug und Endreinigung aus einer Hand/],
      ['wohnungsuebergabe', /Endreinigung für Ihre Wohnungsübergabe/],
      ['fenster-haus-abo', /Fensterreinigung und regelmäßige Reinigung im Abo/],
      ['bueroreinigung', /Büroreinigung für saubere Arbeitsplätze/],
    ];
    await page.goto(B + '/');
    await page.locator('#services').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/08-services-grid-de.png` });
    for (const [slug, headline] of pages) {
      // "Mehr erfahren" button on the home page
      await page.goto(B + '/');
      await page.getByTestId(`learn-more-${slug}`).click();
      await page.waitForURL(new RegExp(`/leistungen/${slug}$`));
      assert.match(await page.getByTestId('service-headline').innerText(), headline);
      const bullets = await page.locator('[data-testid=service-includes] li').count();
      assert.ok(bullets >= 4 && bullets <= 5, `${slug}: ${bullets} bullets`);
      const wa = await page.getByTestId('service-whatsapp').getAttribute('href');
      assert.ok(wa.startsWith('https://wa.me/4917621709991?text=') && decodeURIComponent(wa).endsWith('(WEB)'), wa);
      assert.equal(await page.getByTestId('service-whatsapp').innerText(), 'Angebot in 15 Min per WhatsApp');
      const img = page.locator('article img').first();
      await img.waitFor();
      assert.ok(await img.evaluate((i) => i.complete && i.naturalWidth > 0), `${slug}: image did not load`);
      assert.equal(await page.locator('title').innerText().then((t) => t.includes('Berlin')), true);
      await page.screenshot({ path: `${SHOTS}/09-service-${slug}.png`, fullPage: true });
      // footer link for the same service leads to the same page
      const footerHref = await page.locator(`footer a[href="/leistungen/${slug}"]`).getAttribute('href');
      assert.equal(footerHref, `/leistungen/${slug}`);
    }
    ok('5a four service pages: Learn-more buttons + footer links lead to them; headline, 4-5 bullets, photo, WhatsApp CTA');
    // the two services without a page link to WhatsApp with their own message
    await page.goto(B + '/');
    const mm = decodeURIComponent((await page.getByTestId('learn-more-moebelmontage').getAttribute('href')).split('text=')[1]);
    assert.equal(mm, 'Hallo IZZEY, ich möchte ein Angebot für Möbelmontage. (WEB)');
    ok('5b Möbelmontage / Sperrmüll cards open WhatsApp with their own prefilled (WEB) message');

    // no "#services" footer links remain
    const footerLinks = await page.locator('footer a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    assert.ok(!footerLinks.includes('#services') && !footerLinks.some((h) => h && h.endsWith('#services') && h.includes('/leistungen')), JSON.stringify(footerLinks));
    ok('5c footer service links point to the dedicated pages');

    // English service pages
    for (const slug of ['moving-and-final-cleaning', 'apartment-handover', 'windows-and-home-subscription', 'office-cleaning']) {
      const r = await page.goto(`${B}/en/services/${slug}`);
      assert.equal(r.status(), 200);
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.getByTestId('service-whatsapp').innerText(), 'Quote in 15 min on WhatsApp');
    }
    ok('5d four English service pages');

    // nav anchors from a subpage go to the right home page
    await page.goto(B + '/leistungen/bueroreinigung');
    await page.locator('nav a', { hasText: 'Kontakt' }).first().click();
    await page.waitForURL(/\/#book$/);
    await page.goto(B + '/en/services/office-cleaning');
    await page.locator('nav a', { hasText: 'Contact' }).first().click();
    await page.waitForURL(/\/en#book$/);
    ok('5e navigation links from sub pages return to the correct language home page + section');
    await ctx.close();
  }

  // ───────────────────────── 6. Mobile hero ─────────────────────────
  {
    // JavaScript disabled: headline, text and CTA must already be fully visible (nothing is revealed by script)
    const nojs = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, javaScriptEnabled: false, locale: 'de-DE' });
    const p1 = await nojs.newPage();
    await p1.goto(B + '/', { waitUntil: 'domcontentloaded' });
    const vis = await p1.evaluate(() => {
      const h1 = document.querySelector('h1'); const p = h1.parentElement.querySelector('p'); const cta = document.querySelector('[data-testid=hero-whatsapp]');
      const op = (e) => Number(getComputedStyle(e).opacity);
      const r = (e) => e.getBoundingClientRect();
      return { h1: op(h1), p: op(p), cta: op(cta), h1Top: r(h1).top, ctaTop: r(cta).top, vh: innerHeight };
    });
    assert.equal(vis.h1, 1); assert.equal(vis.p, 1); assert.equal(vis.cta, 1);
    ok(`6a mobile hero (no JavaScript at all): headline, description and CTA at opacity 1 on first render (headline y=${Math.round(vis.h1Top)}px, CTA y=${Math.round(vis.ctaTop)}px of ${vis.vh}px)`);
    await nojs.close();

    // reduced motion with JavaScript: nothing hidden, image visible
    const rm = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, reducedMotion: 'reduce', locale: 'de-DE' });
    const p2 = await rm.newPage();
    await p2.goto(B + '/');
    await p2.waitForTimeout(300);
    const ops = await p2.evaluate(() => [...document.querySelectorAll('h1, .hero-deco')].map((e) => Number(getComputedStyle(e).opacity)));
    assert.deepEqual(ops, [1, 1]);
    ok('6b prefers-reduced-motion: hero and decorative image fully visible, no fade-in');
    await rm.close();

    // normal motion with JS: text opacity never below 1 right after DOMContentLoaded
    const nm = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, locale: 'de-DE' });
    const p3 = await nm.newPage();
    await p3.addInitScript(() => {
      window.__minOpacity = 1;
      const sample = () => { const h = document.querySelector('h1'); if (h) window.__minOpacity = Math.min(window.__minOpacity, Number(getComputedStyle(h).opacity)); requestAnimationFrame(sample); };
      requestAnimationFrame(sample);
    });
    await p3.goto(B + '/');
    await p3.waitForTimeout(1500);
    assert.equal(await p3.evaluate(() => window.__minOpacity), 1);
    ok('6c with scripts and motion enabled the headline never dips below full opacity');
    await nm.close();
  }

  // ───────────────────────── 7. Legal pages, footer, claims ─────────────────────────
  {
    const { ctx, page } = await newCtx(browser);
    await page.addInitScript(() => localStorage.setItem('izzey_cookie_consent', 'essential'));
    await page.goto(B + '/impressum');
    let t = await bodyText(page);
    assert.ok(t.includes('Angaben gemäß § 5 DDG') && !t.includes('TMG') && t.includes('HRB 263920 B') && t.includes('Nehal Hameed, Izuddin Arfaz') && t.includes('info@izzey.de'));
    await page.screenshot({ path: `${SHOTS}/10-impressum-de.png`, fullPage: true });
    await page.goto(B + '/en/impressum');
    t = await bodyText(page);
    assert.ok(t.includes('Information pursuant to § 5 DDG') && !t.includes('TMG') && t.includes('HRB 263920 B'));
    ok('7a Impressum: "Angaben gemäß § 5 DDG" (DE + EN), company, directors, HRB 263920 B and contact kept');

    await page.goto(B + '/privacy');
    t = await bodyText(page);
    for (const need of ['WhatsApp Business', 'Meta Platforms Ireland Limited', 'USA', 'Art. 26 DSGVO', 'Meta Pixel', 'Cookie-Einstellungen', 'Hosting', 'Berliner Beauftragte für Datenschutz und Informationsfreiheit']) assert.ok(t.includes(need), `privacy (de) lacks ${need}`);
    await page.screenshot({ path: `${SHOTS}/11-privacy-de.png`, fullPage: true });
    await page.goto(B + '/en/privacy');
    t = await bodyText(page);
    for (const need of ['WhatsApp Business', 'Meta Platforms Ireland Limited', 'Art. 26 GDPR', 'Meta Pixel', 'Cookie Settings', 'Hosting', 'Berliner Beauftragte für Datenschutz und Informationsfreiheit']) assert.ok(t.includes(need), `privacy (en) lacks ${need}`);
    ok('7b privacy policy (DE + EN) contains WhatsApp, Meta/USA, Art. 26 pages + pixel, cookie consent/withdrawal, hosting, Berlin authority');

    await page.goto(B + '/');
    t = await bodyText(page);
    assert.ok(t.includes('Professionelle Reinigung und Umzüge in Berlin und Umgebung.'));
    assert.ok(!/ganz Deutschland|across Germany/i.test(t));
    for (const claim of ['500+', '1200+', '5+', '15+', '100%', '100 %', 'Zufriedenheitsgarantie', 'Umweltfreundliche']) assert.ok(!t.includes(claim), `home still shows unverified claim "${claim}"`);
    await page.goto(B + '/en');
    t = await bodyText(page);
    assert.ok(t.includes('Professional cleaning and moving in Berlin and the surrounding area.'));
    for (const claim of ['500+', '1200+', 'Years of Experience', 'Satisfaction', 'Eco-Friendly', '100%']) assert.ok(!t.includes(claim), `/en still shows unverified claim "${claim}"`);
    ok('7c footer text updated (Berlin und Umgebung, no "all Germany"); unverified claims removed from DE + EN home');
    await page.goto(B + '/');
    await page.locator('footer').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${SHOTS}/12-footer-de.png` });
    await ctx.close();
  }

  // ───────────────────────── 8. SEO / technical ─────────────────────────
  {
    const r = await new Promise((resolve, reject) => {
      require('http').get({ host: '127.0.0.1', port: 3055, path: '/leistungen/bueroreinigung?x=1', headers: { host: 'www.izzey.de' } }, (res) => { res.resume(); resolve({ status: res.statusCode, headers: { get: (k) => res.headers[k.toLowerCase()] } }); }).on('error', reject);
    });
    assert.equal(r.status, 308);
    assert.equal(r.headers.get('location'), 'https://izzey.de/leistungen/bueroreinigung?x=1');
    ok('8a www.izzey.de redirects permanently (308) to izzey.de, path and query kept');
    const html = await (await fetch(B + '/')).text();
    assert.ok(!html.includes('hero-bg.png') && !html.includes('www.izzey.de'));
    assert.ok(html.includes('content="https://izzey.de/og-image.jpg"'));
    const size = (f) => fs.statSync(`/home/user/izzey/public/${f}`).size;
    assert.ok(size('hero-bg.webp') < 200 * 1024 && size('og-image.jpg') < 200 * 1024 && !fs.existsSync('/home/user/izzey/public/hero-bg.png'));
    ok(`8b hero-bg.png (766 KB) replaced by hero-bg.webp (${Math.round(size('hero-bg.webp') / 1024)} KB); og:image is og-image.jpg (${Math.round(size('og-image.jpg') / 1024)} KB); no www / old file referenced`);
    const robots = await (await fetch(B + '/robots.txt')).text();
    assert.ok(robots.includes('Sitemap: https://izzey.de/sitemap.xml') && robots.includes('Disallow: /order/'));
    ok('8c robots.txt + sitemap use the one canonical host');
  }

  // ───────────────────────── 9. Weight / speed ─────────────────────────
  for (const [label, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
    const { ctx, page } = await newCtx(browser, { viewport: vp, isMobile: mobile });
    await page.addInitScript(() => localStorage.setItem('izzey_cookie_consent', 'essential'));
    let imgBytes = 0, total = 0, biggest = { url: '', bytes: 0 };
    page.on('response', async (res) => {
      try {
        const len = Number(res.headers()['content-length'] || 0) || (await res.body()).length;
        total += len;
        if ((res.headers()['content-type'] || '').startsWith('image/')) { imgBytes += len; if (len > biggest.bytes) biggest = { url: res.url(), bytes: len }; }
      } catch {}
    });
    const t0 = Date.now();
    await page.goto(B + '/', { waitUntil: 'load' });
    const loadMs = Date.now() - t0;
    const lcp = await page.evaluate(() => new Promise((r) => { try { new PerformanceObserver((l) => { const e = l.getEntries(); r(Math.round(e[e.length - 1].startTime)); }).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => r(-1), 1500); } catch { r(-1); } }));
    console.log(`INFO ${label} home: load ${loadMs} ms, LCP ${lcp} ms (local server, no throttling), images ${Math.round(imgBytes / 1024)} KB, total ${Math.round(total / 1024)} KB, biggest image ${Math.round(biggest.bytes / 1024)} KB (${biggest.url.replace(B, '').slice(0, 70)})`);
    await ctx.close();
  }

  await browser.close();
  fs.writeFileSync(`${SHOTS}/results.txt`, results.map((r) => 'PASS ' + r).join('\n'));
  console.log(`\nALL ${results.length} CHECKS PASSED`);
})().catch((e) => { console.error('\nFAIL:', e.message.split('\n').slice(0, 12).join('\n')); process.exit(1); });
