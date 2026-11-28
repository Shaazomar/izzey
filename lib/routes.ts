import type { Lang } from './site-config';
import { SERVICES } from './services';

export const LEGAL_PAGES = ['impressum', 'privacy', 'terms'] as const;
export type LegalPage = (typeof LEGAL_PAGES)[number];

/** German lives at the root, English under /en. */
export const homePath = (lang: Lang) => (lang === 'de' ? '/' : '/en');
export const legalPath = (lang: Lang, page: LegalPage) => (lang === 'de' ? `/${page}` : `/en/${page}`);
export const servicePath = (lang: Lang, slugDe: string) => {
  const s = SERVICES.find((x) => x.slug.de === slugDe || x.slug.en === slugDe);
  if (!s) return homePath(lang);
  return lang === 'de' ? `/leistungen/${s.slug.de}` : `/en/services/${s.slug.en}`;
};
/** Section anchor on the home page of a language: /#book or /en#book */
export const homeAnchor = (lang: Lang, id: string) => (lang === 'de' ? `/#${id}` : `/en#${id}`);

/** Equivalent URL of the current page in the other language (language switcher). */
export function alternatePath(pathname: string, to: Lang): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  // normalise to a language-neutral key
  let key: { kind: 'home' } | { kind: 'legal'; page: LegalPage } | { kind: 'service'; slug: string } | null = null;
  const stripped = clean.startsWith('/en') ? clean.slice(3) || '/' : clean;
  if (stripped === '/') key = { kind: 'home' };
  for (const p of LEGAL_PAGES) if (stripped === `/${p}`) key = { kind: 'legal', page: p };
  const svc = stripped.match(/^\/(?:leistungen|services)\/([^/]+)$/);
  if (svc) {
    const found = SERVICES.find((s) => s.slug.de === svc[1] || s.slug.en === svc[1]);
    if (found) key = { kind: 'service', slug: found.slug.de };
  }
  if (!key) return homePath(to);
  if (key.kind === 'home') return homePath(to);
  if (key.kind === 'legal') return legalPath(to, key.page);
  return servicePath(to, key.slug);
}
