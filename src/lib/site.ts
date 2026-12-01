// ============================================================
// Gegevens van de winkel, op één plek
// ------------------------------------------------------------
// Naam, adres van de site, e-mail en bedrijfsgegevens. Alles wat deze gegevens
// toont of doorgeeft (titels, sitemap, gestructureerde gegevens voor
// zoekmachines, footer, facturen, productfeeds) leest ze hier.
//
// LET OP: het adres van de site en het e-mailadres zijn aannames zolang het
// domein niet vaststaat. Het adres kan zonder de code te wijzigen worden gezet
// met de omgevingsvariabele NEXT_PUBLIC_SITE_URL.
// ============================================================

export const SITE = {
  naam: 'Wasplek',
  /** Adres van de site, zonder schuine streep aan het eind. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://wasplek.nl').trim().replace(/\/+$/, ''),
  email: 'info@wasplek.nl',
  telefoon: '085 060 8618',
  /** Voor tel:-links en gestructureerde gegevens. */
  telefoonInternationaal: '+31850608618',
  openingstijden: 'Ma-Vr: 9:00-17:00',

  /** De rechtspersoon achter de winkel. */
  bedrijf: 'Noord Trading B.V.',
  kvk: '96813091',
  btw: 'NL867772979B01',
  adres: {
    straat: 'Brandemeer 4a',
    postcode: '8501TV',
    plaats: 'Joure',
    land: 'Nederland',
    landcode: 'NL',
  },

  /** Eén zin over de winkel, voor zoekmachines en als standaardomschrijving. */
  omschrijving:
    'Wasmachinekasten voor wasmachine en droger: naast elkaar, gestapeld of los. Op werkhoogte, met opbergruimte, soft-close en 10 jaar garantie.',
  /** Standaardafbeelding bij het delen van een link (1200 x 630). */
  deelAfbeelding: '/og-wasplek.jpg',
} as const;

/** Volledig adres van een pad op de site: "/contact" -> "https://…/contact". */
export function siteUrl(pad = '/'): string {
  if (/^https?:\/\//.test(pad)) return pad;
  const schoon = pad.startsWith('/') ? pad : `/${pad}`;
  return schoon === '/' ? SITE.url : `${SITE.url}${schoon}`;
}
