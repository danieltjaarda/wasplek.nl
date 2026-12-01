import type { StoredProduct } from './productStore';
import kasten from '@/data/kasten.json';
import teksten from '@/data/kast-teksten.json';

// ============================================================
// Het assortiment wasmachinekasten
// ------------------------------------------------------------
// De kasten staan in src/data/kasten.json. Dat bestand wordt gemaakt door
// `node scripts/kasten-importeren.mjs` (haalt producten, prijzen en maten op).
// De winkel leest het rechtstreeks: er hoeft niets in de opslag te staan om de
// kasten te tonen. Wat in het adminpaneel aan een kast wordt gewijzigd komt
// wel in de opslag en gaat dan voor op dit bestand (zie productStore.ts).
// ============================================================

// ------------------------------------------------------------
// Eigen teksten
// ------------------------------------------------------------
// De import neemt de omschrijvingen van de leverancier over. Die staan
// letterlijk ook op hun eigen site; voor zoekmachines is dat dubbele inhoud.
// Daarom krijgt elke kast hier de eigen tekst uit src/data/kast-teksten.json:
// een korte regel, wat de kast is en voor wie. Bij de uitvoering met
// zijkasten (+) staat erbij hoeveel breder hij is dan de gewone uitvoering.
// Een kast zonder eigen tekst houdt de tekst uit de import.
type EigenTekst = { tagline: string; kern: string; gebruik: string; plusTagline: string; plus: string };
const EIGEN = teksten as Record<string, EigenTekst>;

function metEigenTekst(product: StoredProduct, _index: number, alle: StoredProduct[]): StoredProduct {
  const info = product.kast;
  const eigen = info ? EIGEN[`${info.serie}-${info.model}`] : undefined;
  if (!info || !eigen) return product;

  const naam = `${info.serie} ${info.model}`;
  let tagline = eigen.tagline;
  let beschrijving = [eigen.kern, eigen.gebruik];
  if (info.plus) {
    const gewoon = alle.find(ander => ander.kast?.serie === info.serie && ander.kast?.model === info.model && !ander.kast?.plus);
    const verschil = gewoon?.kast ? `: ${info.breedte} breed in plaats van ${gewoon.kast.breedte}` : '';
    tagline = eigen.plusTagline;
    beschrijving = [`De ${naam} + is de ${naam} met extra zijkasten${verschil}.`, eigen.plus];
  }
  return {
    ...product,
    description: tagline,
    descriptionHtml: beschrijving.map(alinea => `<p>${alinea}</p>`).join(''),
    kast: { ...info, tagline, beschrijving },
  };
}

const CATALOGUS = (kasten as unknown as StoredProduct[]).map(metEigenTekst);

export function getKasten(): StoredProduct[] {
  return CATALOGUS;
}

/**
 * Het assortiment met daaroverheen wat er in de opslag staat: een opgeslagen
 * product vervangt de kast met hetzelfde id, en producten die alleen in de
 * opslag staan komen erachter.
 */
export function metCatalogus(opgeslagen: StoredProduct[]): StoredProduct[] {
  if (opgeslagen.length === 0) return CATALOGUS;
  const perId = new Map(opgeslagen.map(product => [product.id, product]));
  const kastIds = new Set(CATALOGUS.map(kast => kast.id));
  return [
    ...CATALOGUS.map(kast => perId.get(kast.id) ?? kast),
    ...opgeslagen.filter(product => !kastIds.has(product.id)),
  ];
}

export function getKast(idOfHandle: string): StoredProduct | null {
  return CATALOGUS.find(kast => kast.id === idOfHandle || kast.handle === idOfHandle) ?? null;
}
