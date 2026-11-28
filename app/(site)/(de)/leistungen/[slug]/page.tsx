import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ServicePage from '@/components/site/ServicePage';
import { SERVICE_PAGES } from '@/lib/services';
import { pageMetadata } from '@/lib/seo';

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICE_PAGES.map((s) => ({ slug: s.slug.de }));
}

const find = (slug: string) => SERVICE_PAGES.find((s) => s.slug.de === slug);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const service = find((await params).slug);
  if (!service) return {};
  const c = service.content.de;
  return pageMetadata({
    lang: 'de',
    paths: { de: `/leistungen/${service.slug.de}`, en: `/en/services/${service.slug.en}` },
    title: `${c.title} Berlin | Izzey clean & move`,
    description: c.metaDescription,
  });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const service = find((await params).slug);
  if (!service) notFound();
  return <ServicePage lang="de" service={service} />;
}
