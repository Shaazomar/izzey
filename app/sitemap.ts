import { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site-config';
import { LEGAL_PAGES, homePath, legalPath, servicePath } from '@/lib/routes';
import { SERVICE_PAGES } from '@/lib/services';

const abs = (p: string) => (p === '/' ? `${SITE_URL}/` : `${SITE_URL}${p}`);

type Entry = MetadataRoute.Sitemap[number];

/** Every page in both languages, each with hreflang alternates. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const make = (de: string, en: string, changeFrequency: Entry['changeFrequency'], priority: number): Entry[] =>
    (['de', 'en'] as const).map((l) => ({
      url: abs(l === 'de' ? de : en),
      lastModified: now,
      changeFrequency,
      priority,
      alternates: { languages: { de: abs(de), en: abs(en) } },
    }));

  return [
    ...make(homePath('de'), homePath('en'), 'weekly', 1),
    ...SERVICE_PAGES.flatMap((s) => make(servicePath('de', s.slug.de), servicePath('en', s.slug.de), 'monthly', 0.8)),
    ...LEGAL_PAGES.flatMap((p) => make(legalPath('de', p), legalPath('en', p), 'yearly', 0.3)),
  ];
}
