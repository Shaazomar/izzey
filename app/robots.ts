import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/order/', '/erp/'],
    },
    sitemap: 'https://izzey.de/sitemap.xml',
  };
}
