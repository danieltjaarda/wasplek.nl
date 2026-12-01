import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

// Wat zoekmachines mogen bezoeken. Alles van de winkel mag; het beheer, het
// afrekenen en de interne adressen (/api) niet. De productfeeds voor Google en
// Meta staan onder /api en zijn daarom apart toegestaan.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/google-feed', '/api/facebook-feed'],
        disallow: ['/api/', '/admin', '/checkout', '/order-confirmation'],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
