import type { KastInfo, Product } from '@/types';
import UITSNEDES from '@/data/kast-uitsnedes.json';

// ============================================================
// Wasmachinekasten: series, prijzen en vaste gegevens
// ------------------------------------------------------------
// Alles wat de pagina's over de kasten moeten weten en wat niet per product
// verschilt staat hier. De producten zelf staan in src/data/kasten.json.
// ============================================================

export type SerieSlug = 'enkel' | 'dubbel' | 'stapel';

export const SERIES: Array<{
  slug: SerieSlug;
  serie: KastInfo['serie'];
  titel: string;
  uitleg: string;
  label: string;
  foto: string;
  /** De kast los, met doorzichtige achtergrond (voor "Ontdek onze series"). */
  uitsnede: string;
}> = [
  {
    slug: 'dubbel',
    serie: 'Dubbel',
    titel: 'Dubbel',
    uitleg: 'Wasmachine en droger naast elkaar, allebei op werkhoogte.',
    label: '2 naast elkaar',
    foto: '/kasten/kast-dubbel.jpg',
    uitsnede: '/kasten/serie-dubbel.png',
  },
  {
    slug: 'stapel',
    serie: 'Stapel',
    titel: 'Stapel',
    uitleg: 'Wasmachine en droger boven elkaar. Past ook in een smalle ruimte.',
    label: '2 gestapeld',
    foto: '/kasten/kast-stapel.jpg',
    uitsnede: '/kasten/serie-stapel.png',
  },
  {
    slug: 'enkel',
    serie: 'Enkel',
    titel: 'Enkel',
    uitleg: 'Voor één wasmachine of droger, met opbergruimte eromheen.',
    label: '1 machine',
    foto: '/kasten/kast-enkel.jpg',
    uitsnede: '/kasten/serie-enkel.png',
  },
];

/**
 * Per overzichtspagina het zoekwoord waar die pagina op gericht is: de hoofdkop (h1),
 * de paginatitel en de omschrijving voor zoekmachines. Elke pagina heeft een eigen
 * zoekwoord, zodat de pagina's niet met elkaar concurreren:
 *   alle kasten  → wasmachine kast / wasmachinekast
 *   dubbel       → dubbele wasmachinekast (wasmachine en droger naast elkaar)
 *   stapel       → wasmachine en droger op elkaar (droger op wasmachine)
 *   enkel        → wasmachinekast voor één machine
 * De pagina voor wasmachine én droger samen staat op /wasmachine-droger-kast.
 */
export const OVERZICHT_ZOEK: Record<SerieSlug | 'alle', { kop: string; titel: string; omschrijving: string }> = {
  alle: {
    kop: 'Wasmachinekasten',
    titel: 'Wasmachine kast kopen: alle wasmachinekasten',
    omschrijving: 'Een kast voor je wasmachine en droger: naast elkaar, op elkaar of voor één machine. Op werkhoogte, met opbergruimte, soft-close en 10 jaar garantie.',
  },
  dubbel: {
    kop: 'Dubbele wasmachinekast',
    titel: 'Dubbele wasmachinekast voor wasmachine en droger',
    omschrijving: 'Een dubbele wasmachinekast zet wasmachine en droger naast elkaar op werkhoogte. Van 135 tot 235 cm breed, in wit en antraciet, met 10 jaar garantie.',
  },
  stapel: {
    kop: 'Wasmachine en droger op elkaar',
    titel: 'Wasmachine en droger op elkaar: de stapelkast',
    omschrijving: 'Wasmachine en droger op elkaar in een stevige stapelkast: de droger staat in een eigen vak boven de wasmachine. Met uittrekbare plank en 10 jaar garantie.',
  },
  enkel: {
    kop: 'Wasmachinekast voor één machine',
    titel: 'Wasmachinekast voor één machine: de Enkel-serie',
    omschrijving: 'Een wasmachinekast voor één wasmachine of droger. De machine staat op werkhoogte, met een uittrekbare plank en opbergruimte. Vanaf 67,5 cm breed.',
  },
};

/** Wat voor elke kast geldt (bron: de productinformatie van de fabrikant). */
export const KAST_VAST = {
  garantie: '10 jaar garantie',
  retour: '30 dagen retour',
  levertijd: '5–10 werkdagen',
  kleuren: 'Wit of antraciet',
};

export const KAST_PLUSPUNTEN = [
  'Wasmachine en droger op werkhoogte',
  'Uittrekbare plank voor je wasmand',
  'Soft-close deuren en lades',
  'Vochtbestendige afwerking',
  'Antitrilpootjes en kiepzekering',
  'Metalen handgrepen',
  'Verstelbare steunen',
  'Montage met plug-and-play systeem',
];

export function isKast(product?: Pick<Product, 'kast'> | null): product is Product & { kast: KastInfo } {
  return !!product?.kast;
}

export function isSerieSlug(waarde: string): waarde is SerieSlug {
  return SERIES.some(serie => serie.slug === waarde);
}

/** € 744,46 – zonder centen als het een rond bedrag is. */
export function prijs(bedrag: number): string {
  const rond = Math.abs(bedrag - Math.round(bedrag)) < 0.005;
  return `€${bedrag.toLocaleString('nl-NL', {
    minimumFractionDigits: rond ? 0 : 2,
    maximumFractionDigits: rond ? 0 : 2,
  })}`;
}

export interface VanafPrijs {
  prijs: number;
  was?: number;
}

/** De laagste prijs per serie, voor "vanaf …" op de homepage en de overzichten. */
export function vanafPrijzen(products: Product[]): Partial<Record<SerieSlug, VanafPrijs>> {
  const resultaat: Partial<Record<SerieSlug, VanafPrijs>> = {};
  for (const { slug, serie } of SERIES) {
    const goedkoopste = products
      .filter(product => product.kast?.serie === serie && product.price > 0)
      .sort((a, b) => a.price - b.price)[0];
    if (!goedkoopste) continue;
    resultaat[slug] = {
      prijs: goedkoopste.price,
      was: goedkoopste.compareAtPrice && goedkoopste.compareAtPrice > goedkoopste.price ? goedkoopste.compareAtPrice : undefined,
    };
  }
  return resultaat;
}

/** Kleuren van de bolletjes bij een kleurkeuze. */
export const KAST_KLEUREN: Record<string, string> = {
  Wit: '#FFFFFF',
  Antraciet: '#3F4245',
};

/** De langste levertijd van een kast, in werkdagen (zie KAST_VAST.levertijd). */
export const KAST_LEVERTIJD_WERKDAGEN = 10;

/** De eerste dag waarop een kast bezorgd kan worden: zoveel werkdagen na vandaag. */
export function eersteBezorgdagKast(vanaf: Date = new Date(), werkdagen: number = KAST_LEVERTIJD_WERKDAGEN): Date {
  const dag = new Date(vanaf);
  let geteld = 0;
  while (geteld < werkdagen) {
    dag.setDate(dag.getDate() + 1);
    const weekdag = dag.getDay();
    if (weekdag !== 0 && weekdag !== 6) geteld++;
  }
  return dag;
}

/** "Kleur: Antraciet · Handgreep: Zwart" voor een regel in de winkelwagen. */
export function keuzeTekst(opties?: Array<{ name: string; value: string }> | null): string {
  return (opties || [])
    .filter(optie => optie.name !== 'Title')
    .map(optie => `${optie.name}: ${optie.value}`)
    .join(' · ');
}

/**
 * De kast uit een productfoto, los van de kamer (zie scripts/beelden/uitsnedes.mjs).
 * De uitsnede heeft dezelfde maat als de foto en past er precies overheen; daarmee
 * laat de productkaart bij aanwijzen de kamer wegvallen. Niet elke foto heeft er een.
 */
export function uitsnedeVoor(foto?: string | null): string | undefined {
  if (!foto) return undefined;
  const sleutel = foto.split('?')[0].split('/').pop()?.toLowerCase();
  return sleutel ? (UITSNEDES as Record<string, string>)[sleutel] : undefined;
}
