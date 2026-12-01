import type { Metadata } from 'next';
import { SITE, siteUrl } from '@/lib/site';

// ============================================================
// Gegevens voor zoekmachines
// ------------------------------------------------------------
// `paginaMeta` maakt per pagina de titel, de omschrijving, het canonieke adres
// en de gegevens voor het delen van een link (Open Graph). Elke pagina die in
// zoekmachines mag komen gebruikt deze functie, zodat geen pagina zonder
// canoniek adres of deelafbeelding blijft.
//
// De functies eronder maken gestructureerde gegevens (JSON-LD): wie de winkel
// is, het kruimelpad, een product met prijs, en vragen met antwoorden.
// `JsonLd` in src/components/JsonLd.tsx zet ze in de pagina.
// ============================================================

interface PaginaMeta {
  /** Titel zonder de naam van de winkel; die komt er vanzelf achter. */
  titel: string;
  omschrijving: string;
  /** Pad van de pagina, bijvoorbeeld "/wasmachinekasten". */
  pad: string;
  /** Afbeelding bij het delen; standaard die van de winkel. */
  afbeelding?: { url: string; alt?: string; width?: number; height?: number };
  /** Niet in zoekmachines (winkelwagen, afrekenen en dergelijke). */
  nietIndexeren?: boolean;
  /** De titel staat al helemaal goed (dan komt de winkelnaam er niet achter). */
  titelCompleet?: boolean;
}

/** Kort een tekst in op een woordgrens, zodat een omschrijving niet midden in een woord stopt. */
export function inkorten(tekst: string, maximum = 155): string {
  const schoon = tekst.replace(/\s+/g, ' ').trim();
  if (schoon.length <= maximum) return schoon;
  const stuk = schoon.slice(0, maximum - 1);
  // Liefst stoppen aan het eind van een zin, anders bij een spatie.
  const zin = stuk.lastIndexOf('. ');
  if (zin > maximum * 0.55) return stuk.slice(0, zin + 1);
  return `${stuk.slice(0, stuk.lastIndexOf(' ')).replace(/[,;:–-]+$/, '')}…`;
}

export function paginaMeta({ titel, omschrijving, pad, afbeelding, nietIndexeren = false, titelCompleet = false }: PaginaMeta): Metadata {
  const volledigeTitel = titelCompleet ? titel : `${titel} | ${SITE.naam}`;
  const tekst = inkorten(omschrijving);
  const beeld = afbeelding ?? { url: SITE.deelAfbeelding, width: 1200, height: 630, alt: `${SITE.naam}: wasmachinekasten` };
  return {
    title: volledigeTitel,
    description: tekst,
    alternates: { canonical: pad },
    robots: nietIndexeren ? { index: false, follow: false } : undefined,
    openGraph: {
      type: 'website',
      locale: 'nl_NL',
      siteName: SITE.naam,
      url: pad,
      title: volledigeTitel,
      description: tekst,
      images: [beeld],
    },
    twitter: {
      card: 'summary_large_image',
      title: volledigeTitel,
      description: tekst,
      images: [beeld.url],
    },
  };
}

// ------------------------------------------------------------
// Gestructureerde gegevens
// ------------------------------------------------------------

/** Wie de winkel is: naam, logo en contactgegevens. */
export function organisatieSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE.url}/#organisatie`,
    name: SITE.naam,
    legalName: SITE.bedrijf,
    url: SITE.url,
    logo: siteUrl('/wasplek-logo.png'),
    email: SITE.email,
    telephone: SITE.telefoonInternationaal,
    vatID: SITE.btw,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.adres.straat,
      postalCode: SITE.adres.postcode,
      addressLocality: SITE.adres.plaats,
      addressCountry: SITE.adres.landcode,
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      telephone: SITE.telefoonInternationaal,
      email: SITE.email,
      availableLanguage: ['Dutch'],
      areaServed: ['NL', 'BE'],
    },
  };
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE.url}/#website`,
    name: SITE.naam,
    url: SITE.url,
    description: SITE.omschrijving,
    inLanguage: 'nl-NL',
    publisher: { '@id': `${SITE.url}/#organisatie` },
  };
}

/** Het kruimelpad: [{ naam: 'Wasmachinekasten', pad: '/wasmachinekasten' }, …]. "Home" komt er vanzelf voor. */
export function kruimelSchema(stappen: Array<{ naam: string; pad: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ naam: 'Home', pad: '/' }, ...stappen].map((stap, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: stap.naam,
      item: siteUrl(stap.pad),
    })),
  };
}

/** Vragen met antwoorden zoals ze op de pagina staan. */
export function vragenSchema(vragen: Array<{ vraag: string; antwoord: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: vragen.map(({ vraag, antwoord }) => ({
      '@type': 'Question',
      name: vraag,
      acceptedAnswer: { '@type': 'Answer', text: antwoord },
    })),
  };
}

/** "135 cm" of "67,5 cm" als getal; undefined als er geen getal in staat. */
function getal(tekst?: string): number | undefined {
  const waarde = parseFloat((tekst || '').replace(',', '.'));
  return Number.isNaN(waarde) ? undefined : waarde;
}

/**
 * Een product met prijs en maten. Zonder beoordelingen: die zijn er niet, en
 * verzonnen cijfers horen hier niet. De prijs is die van de goedkoopste uitvoering,
 * dezelfde die bovenaan de productpagina staat.
 */
export function productSchema(product: {
  naam: string;
  omschrijving: string;
  pad: string;
  fotos: string[];
  prijs: number;
  leverbaar: boolean;
  breedte?: string;
  hoogte?: string;
  diepte?: string;
  gewicht?: string;
  /** Het nummer van de getoonde uitvoering; gelijk aan het id in de productfeed. */
  sku?: string;
  /** Het adres waarop precies deze uitvoering te koop is (met ?variant=...); standaard `pad`. */
  aanbodPad?: string;
}) {
  const maat = (tekst: string | undefined, eenheid: string) => {
    const waarde = getal(tekst);
    return waarde === undefined ? undefined : { '@type': 'QuantitativeValue', value: waarde, unitCode: eenheid };
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.naam,
    description: product.omschrijving,
    image: product.fotos,
    category: 'Wasmachinekast',
    sku: product.sku,
    brand: { '@type': 'Brand', name: SITE.naam },
    url: siteUrl(product.pad),
    width: maat(product.breedte, 'CMT'),
    height: maat(product.hoogte, 'CMT'),
    depth: maat(product.diepte, 'CMT'),
    weight: maat(product.gewicht, 'KGM'),
    offers: {
      '@type': 'Offer',
      url: siteUrl(product.aanbodPad || product.pad),
      priceCurrency: 'EUR',
      price: product.prijs.toFixed(2),
      availability: product.leverbaar ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITE.url}/#organisatie` },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: ['NL', 'BE'],
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 30,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/FreeReturn',
      },
    },
  };
}

/** Een adviesartikel: kop, omschrijving, foto, datum en wie het geschreven heeft (de winkel). */
export function artikelSchema(artikel: { titel: string; omschrijving: string; pad: string; foto: string; datum: string; bijgewerkt: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: artikel.titel,
    description: artikel.omschrijving,
    image: [siteUrl(artikel.foto)],
    datePublished: artikel.datum,
    dateModified: artikel.bijgewerkt,
    inLanguage: 'nl-NL',
    mainEntityOfPage: siteUrl(artikel.pad),
    author: { '@id': `${SITE.url}/#organisatie` },
    publisher: { '@id': `${SITE.url}/#organisatie` },
  };
}

/** Een lijst met pagina's (bijvoorbeeld de kasten op een overzichtspagina). */
export function lijstSchema(naam: string, items: Array<{ naam: string; pad: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: naam,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.naam,
      url: siteUrl(item.pad),
    })),
  };
}
