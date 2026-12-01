import { unstable_cache } from 'next/cache';
import { getShopifyCollection, getShopifyProducts } from '@/services/shopifyService';
import { STOREFRONT_TAG } from './storefrontCache';

// ============================================================
// Productgegevens voor de vooraf klaargezette pagina's
// ------------------------------------------------------------
// Dezelfde gegevens als de winkel altijd al gebruikte (met de voorraad erop
// toegepast), maar een minuut bewaard. Daardoor hoeft een pagina niet bij elk
// bezoek naar de opslag en kan Next hem vooraf klaarzetten. Bij een bestelling
// of een wijziging in het adminpaneel vervalt het bewaarde direct
// (zie storefrontCache.ts).
// ============================================================

const SECONDS = 60;

export const getStorefrontProducts = unstable_cache(
  async () => getShopifyProducts(200),
  ['storefront-products'],
  { revalidate: SECONDS, tags: [STOREFRONT_TAG] }
);

export const getStorefrontCollection = unstable_cache(
  async (handle: string) => getShopifyCollection(handle),
  ['storefront-collection'],
  { revalidate: SECONDS, tags: [STOREFRONT_TAG] }
);
