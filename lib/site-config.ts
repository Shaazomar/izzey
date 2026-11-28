// Central, non-secret site configuration. Anything that must be filled in by the business
// (VAT ID, insurance, hosting, review data, social usernames) lives here, so no placeholder text ends up on the site.

export type Lang = 'de' | 'en';

/** One canonical host. www.izzey.de is redirected to this in middleware. */
export const SITE_URL = 'https://izzey.de';

export const CONTACT = {
  phoneDisplay: '+49 176 2170 9991',
  phoneTel: '+4917621709991',
  whatsappNumber: '4917621709991',
  email: 'info@izzey.de',
  addressLine: 'Alt-Moabit 58, 10555 Berlin, Germany',
};

/** Meta Pixel ID (Events Manager). Unset = the pixel is never loaded. */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || '';
/** Meta domain verification meta tag content (alternative to the DNS TXT record). */
export const META_DOMAIN_VERIFICATION = process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION || '';

export const SOCIAL = {
  // Replace with the vanity URL (e.g. https://www.facebook.com/izzey.de) once the page username exists.
  facebook: 'https://www.facebook.com/profile.php?id=61564135116273',
  instagram: 'https://www.instagram.com/izzey.de/',
};

/** Filled in by the business once known; sections stay hidden while empty. */
export const BUSINESS_FACTS: {
  vatId: string;
  insurance: { insurer: string; coverage: string } | null;
  hosting: { name: string; address: string } | null;
  googleRating: { score: number; count: number; url: string } | null;
} = {
  vatId: '',
  insurance: null,
  hosting: null,
  googleRating: null,
};

/** Genuine, permissioned customer reviews only. Empty = the reviews section is not rendered. */
export const REVIEWS: { text: string; author: string; source: 'Google'; url?: string }[] = [];

/** Prefilled WhatsApp texts. Every message ends with the source code (WEB). */
const WA_GENERAL: Record<Lang, string> = {
  de: 'Hallo IZZEY, ich möchte ein Angebot. (WEB)',
  en: 'Hello IZZEY, I would like a quote. (WEB)',
};

export function whatsappUrl(lang: Lang, topic?: string): string {
  const text = topic
    ? lang === 'de'
      ? `Hallo IZZEY, ich möchte ein Angebot für ${topic}. (WEB)`
      : `Hello IZZEY, I would like a quote for ${topic}. (WEB)`
    : WA_GENERAL[lang];
  return `https://wa.me/${CONTACT.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
