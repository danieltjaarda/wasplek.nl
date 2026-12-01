import type { MetadataRoute } from 'next';
import { getStorefrontProducts } from '@/lib/storefrontData';
import { SERIES, isKast } from '@/lib/kast';
import { siteUrl } from '@/lib/site';
import { ARTIKELEN } from '@/content/advies';

// De lijst met pagina's voor zoekmachines: de winkelpagina's, elke kast en de
// informatiepagina's. Pagina's die niet in zoekmachines horen (afrekenen,
// beheer) staan er niet in. Hooguit een uur oud.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const nu = new Date();
  const pagina = (pad: string, changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly', priority: number): MetadataRoute.Sitemap[number] => ({
    url: siteUrl(pad),
    lastModified: nu,
    changeFrequency,
    priority,
  });

  let kasten: MetadataRoute.Sitemap = [];
  try {
    kasten = (await getStorefrontProducts())
      .filter(isKast)
      .filter(product => !!product.handle)
      .map(product => ({
        ...pagina(`/products/${product.handle}`, 'weekly', 0.8),
        images: product.image ? [product.image] : undefined,
      }));
  } catch (fout) {
    console.error('Sitemap: de kasten konden niet worden opgehaald', fout);
  }

  return [
    pagina('/', 'daily', 1),
    pagina('/wasmachinekasten', 'daily', 0.9),
    ...SERIES.map(serie => pagina(`/wasmachinekasten/${serie.slug}`, 'weekly', 0.9)),
    pagina('/wasmachine-droger-kast', 'weekly', 0.9),
    pagina('/wasmachine-verhoger', 'monthly', 0.7),
    pagina('/samenstellen', 'weekly', 0.9),
    ...kasten,
    pagina('/advies', 'weekly', 0.6),
    ...ARTIKELEN.map(artikel => ({ ...pagina(`/advies/${artikel.slug}`, 'monthly', 0.6), lastModified: new Date(`${artikel.bijgewerkt}T12:00:00`) })),
    pagina('/contact', 'monthly', 0.5),
    pagina('/over-ons', 'monthly', 0.5),
    pagina('/zakelijk', 'monthly', 0.5),
    pagina('/verzending', 'monthly', 0.4),
    pagina('/retourneren', 'monthly', 0.4),
    pagina('/herroepingsrecht', 'yearly', 0.2),
    pagina('/algemene-voorwaarden', 'yearly', 0.2),
    pagina('/privacy', 'yearly', 0.2),
    pagina('/colofon', 'yearly', 0.2),
  ];
}
