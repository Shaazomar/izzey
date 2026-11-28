# izzey.de pre-launch status

Evidence: `npm test` (45 automated tests) and `tests/e2e/website.e2e.js` (38 browser checks, desktop and mobile, screenshots). Both were run against a production build. The e2e run used a stubbed Meta script, a stubbed WhatsApp host and a mock email provider, so it never contacted Meta, WhatsApp or a real mailbox.

## Done in code and tested

| # | Item | How it was verified |
|---|------|---------------------|
| 1 | German by default, `/` German and `/en` English, `<html lang>`, remembered language | e2e 1a-1e |
| 2 | WhatsApp: floating button on every page, hero CTA, exact link, `(WEB)` suffix | e2e 2a-2c, unit test of the link |
| 3 | Booking form wording, service list, size field, consent checkbox, confirmation text | e2e 3a-3e, API tests |
| 5 | Footer text "Professionelle Reinigung und Umzüge in Berlin und Umgebung." | e2e 7c |
| 6 | Impressum "Angaben gemäß § 5 DDG" with the company data kept | e2e 7a |
| 7 | Privacy policy text for all seven topics (DE and EN) | e2e 7b, unit test |
| 8 | Meta Pixel only after "Accept All", remembered, withdrawable from the footer | e2e 4a-4h |
| 9 | `Contact` on WhatsApp and phone clicks, `Lead` only after the server confirms | e2e 4d-4f |
| 11 | Four service pages (DE and EN) with bullets, photo, WhatsApp CTA, working links | e2e 5a-5e |
| 12 | Hero visible immediately, no delayed text fade, reduced motion respected | e2e 6a-6c |
| 15 | One host (`www` to `izzey.de`, 308), canonical/og:url per page, hreflang, sitemap, hero image 766 KB to 62 KB | e2e 8a-8c, HTML checks |

## Done in code, but needs something from you

| # | What you need to do |
|---|---------------------|
| 3 | **Email delivery was not tested against a real inbox.** Create a Web3Forms access key, set `WEB3FORMS_ACCESS_KEY` in the production environment, redeploy, submit one real request and confirm the mail arrives. Until then enquiries are saved (visible in the ERP) but no email is sent. |
| 4 | Unproven claims were removed (500+ customers, 1200+ projects, 5+ years, 15+ team members, 100% satisfaction, satisfaction guarantee, eco-friendly). Put a claim back only with proof. For the guarantee, decide the exact terms (what happens if a customer is unhappy) and give them to us. For "Versichert", fill `BUSINESS_FACTS.insurance` in `lib/site-config.ts` (insurer and coverage); the footer then shows it. |
| 6 | Enter the VAT ID in `BUSINESS_FACTS.vatId` once you have it. |
| 7 | **Have a German lawyer review the legal texts.** The hosting section names no provider until you fill `BUSINESS_FACTS.hosting`. |
| 8 | Create the Pixel in Meta Events Manager and set `NEXT_PUBLIC_META_PIXEL_ID`, then redeploy. Without it nothing loads. |
| 10 | In Meta Business Settings, Brand Safety, Domains: add `izzey.de`. Either add the TXT record Meta shows at your DNS provider, or set `NEXT_PUBLIC_META_DOMAIN_VERIFICATION` to the meta-tag content. Then use Test Events: accept cookies, click WhatsApp, check that `Contact` appears. |
| 11 | "ab €..." prices are not shown because no prices were provided. Set `startingPrice` per service in `lib/services.ts`. Please also confirm the "what is included" bullets match your real service scope. |
| 13 | Real Google reviews and the real rating go into `REVIEWS` and `BUSINESS_FACTS.googleRating` in `lib/site-config.ts`; the section stays hidden until then. Real team/van photos replace the current stock-style pictures (files in `public/`). |
| 14 | Facebook and Instagram profile work happens in Meta, not in code. After creating the vanity URL, set `SOCIAL.facebook` in `lib/site-config.ts`. |
| 15 | Make the hosting provider redirect `www.izzey.de` to `izzey.de` as well (the app does it too), and run a real Lighthouse test on the live domain. |

## Not tested here
- Anything on the real production domain, real Meta Test Events, a real WhatsApp app, a real inbox.
- Page speed on a real phone and network (local measurements only).
