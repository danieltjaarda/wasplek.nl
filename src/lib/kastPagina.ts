import type { KastInfo, Product, ProductImage, ProductVariant } from '@/types';
import { KAST_VAST } from '@/lib/kast';

// ============================================================
// Productpagina van een wasmachinekast: gegevens en teksten
// ------------------------------------------------------------
// Alles wat de pagina nodig heeft maar geen opmaak is: welke foto's bij een
// uitvoering horen, welke andere kasten ernaast getoond worden, en de vaste
// teksten van de uitklappers, de materialen en de veelgestelde vragen.
// De opmaak staat in src/app/[locale]/products/[id]/KastProduct*.tsx.
// ============================================================

export type KastProduct = Product & { kast: KastInfo };

/** Namen van de keuzes zoals ze in de productgegevens staan. */
export const OPTIE_KLEUR = 'Kleur';
export const OPTIE_GREEP = 'Handgreep';
export const OPTIE_HOOG = 'Extra hoge bovenkast';
/** Zoveel hoger wordt de kast met de extra hoge bovenkast. */
export const HOOG_EXTRA_CM = 38;

/** "Dubbel 2.0" of "Dubbel 2.0 +": de naam zonder de merknaam ervoor. */
export function korteNaam(kast: KastInfo): string {
  return `${kast.serie} ${kast.model}${kast.plus ? ' +' : ''}`;
}

/** Hoeveel er van de prijs af is; 0 als er geen hogere van-prijs is. */
export function kortingVan(prijs: number, was?: number | null): number {
  return was && was > prijs ? was - prijs : 0;
}

/** Bedrag zonder centen, voor op een label: "€411". Naar beneden afgerond, zodat het label nooit meer belooft dan de echte korting. */
export function rondBedrag(bedrag: number): string {
  return `€${Math.floor(bedrag).toLocaleString('nl-NL')}`;
}

// ------------------------------------------------------------
// Foto's
// ------------------------------------------------------------

/**
 * De foto's van één uitvoering. Elke variant heeft de volgnummers van haar eigen
 * foto's (`fotos`, gevuld door scripts/kasten-importeren.mjs). Heeft een
 * uitvoering er weinig, dan vullen de foto's van de uitvoering die er het meest
 * op lijkt de galerij aan (bijvoorbeeld dezelfde kleur met een andere greep).
 */
export function galerijVan(product: Product, variant?: ProductVariant | null): ProductImage[] {
  const alle = product.images || [];
  const lijst: ProductImage[] = [];
  const voegToe = (foto?: ProductImage | null) => {
    if (foto?.url && !lijst.some(f => f.url === foto.url)) lijst.push(foto);
  };

  // Geen gegevens per uitvoering (bijvoorbeeld een product dat in het adminpaneel is aangepast): alle foto's.
  const perUitvoering = (product.variants || []).some(ander => (ander.fotos || []).length > 0);
  if (!perUitvoering) {
    voegToe(variant?.image);
    if (product.image) voegToe({ url: product.image, altText: product.name });
    alle.forEach(voegToe);
    return lijst;
  }

  voegToe(variant?.image);
  for (const nummer of variant?.fotos || []) voegToe(alle[nummer]);

  if (lijst.length < 4) {
    const eigen = variant?.selectedOptions || [];
    const overeenkomst = (ander: ProductVariant) =>
      (ander.selectedOptions || []).filter(optie => eigen.some(e => e.name === optie.name && e.value === optie.value)).length;
    const buren = (product.variants || [])
      .filter(ander => ander !== variant && (ander.fotos || []).length > 0)
      .sort((a, b) => overeenkomst(b) - overeenkomst(a));
    for (const buur of buren) {
      // De eerste foto van een andere uitvoering is die uitvoering zelf; alleen de detailfoto's erna zijn bruikbaar.
      for (const nummer of (buur.fotos || []).slice(2)) if (lijst.length < 6) voegToe(alle[nummer]);
      if (lijst.length >= 6) break;
    }
  }

  if (lijst.length === 0 && product.image) voegToe({ url: product.image, altText: product.name });
  return lijst;
}

// ------------------------------------------------------------
// Maten en kenmerken
// ------------------------------------------------------------

/** "200 cm" plus een aantal centimeters: "238 cm". */
function plusCm(maat: string, extra: number): string {
  const getal = parseFloat(maat.replace(',', '.'));
  if (Number.isNaN(getal)) return maat;
  return `${(getal + extra).toLocaleString('nl-NL')} cm`;
}

/** Breedte, hoogte, diepte en gewicht; met de extra hoge bovenkast is de kast hoger. */
export function matenVan(kast: KastInfo, hogeBovenkast: boolean): Array<{ label: string; waarde: string }> {
  return [
    { label: 'Breedte', waarde: kast.breedte },
    { label: 'Hoogte', waarde: hogeBovenkast ? plusCm(kast.hoogte, HOOG_EXTRA_CM) : kast.hoogte },
    { label: 'Diepte', waarde: kast.diepte },
    { label: 'Gewicht', waarde: kast.gewicht },
  ].filter(regel => regel.waarde);
}

/** De lijst onder "Maten en gegevens". */
export function kenmerkenVan(kast: KastInfo, heeftHogeBovenkast: boolean): Array<{ label: string; waarde: string }> {
  return [
    { label: 'Afmetingen', waarde: `${kast.breedte.replace(' cm', '')} x ${kast.hoogte.replace(' cm', '')} x ${kast.diepte} (BxHxD)` },
    ...(heeftHogeBovenkast ? [{ label: 'Met extra hoge bovenkast', waarde: `${HOOG_EXTRA_CM} cm hoger` }] : []),
    { label: 'Materiaal', waarde: 'Plaatmateriaal met een melamine afwerking' },
    { label: 'Handgrepen en beslag', waarde: 'Metaal' },
    { label: 'Kleur', waarde: 'Wit of antraciet' },
    { label: 'Draagvermogen', waarde: kast.draagvermogen },
    { label: 'Gewicht van de kast', waarde: kast.gewicht },
    { label: 'Garantie', waarde: '10 jaar' },
  ].filter(regel => regel.waarde);
}

// ------------------------------------------------------------
// Andere kasten bij deze kast
// ------------------------------------------------------------

/**
 * Welke kasten naast deze kast getoond worden:
 *  - `upgrades`  : de eerstvolgende modellen uit dezelfde serie;
 *  - `vergelijk` : dezelfde kast in een andere serie en met/zonder zijkasten;
 *  - `anderen`   : de rest, eerst uit dezelfde serie.
 */
export function verwanten(product: KastProduct, alle: KastProduct[]) {
  const { kast } = product;
  const overige = alle.filter(ander => ander.id !== product.id);
  const zelfdeLijn = (ander: KastProduct) => ander.kast.serie === kast.serie && ander.kast.plus === kast.plus;

  // De eerstvolgende modellen in dezelfde serie (2.0 -> 3.0 en 4.0).
  const model = (ander: KastProduct) => parseFloat(ander.kast.model);
  const upgrades = overige
    .filter(ander => zelfdeLijn(ander) && model(ander) > model(product))
    .sort((a, b) => model(a) - model(b))
    .slice(0, 2);

  const andereSerie = kast.serie === 'Dubbel' ? 'Enkel' : 'Dubbel';
  const vergelijk = [
    overige.find(ander => ander.kast.serie === andereSerie && ander.kast.model === kast.model && ander.kast.plus === kast.plus),
    overige.find(ander => ander.kast.serie === kast.serie && ander.kast.model === kast.model && ander.kast.plus !== kast.plus),
  ].filter((ander): ander is KastProduct => !!ander);

  const alGetoond = new Set([...upgrades, ...vergelijk].map(ander => ander.id));
  const rest = overige.filter(ander => !alGetoond.has(ander.id));
  const anderen = [
    ...rest.filter(ander => ander.kast.serie === kast.serie),
    ...rest.filter(ander => ander.kast.serie !== kast.serie),
  ].slice(0, 8);

  return { upgrades, vergelijk, anderen };
}

// ------------------------------------------------------------
// Vaste teksten
// ------------------------------------------------------------

/** De drie korte punten onder de prijs. */
export function pluspuntenVan(kast: KastInfo): string[] {
  return [`Draagt ${kast.draagvermogen}`, 'Vochtbestendig', 'Vangt trillingen op'];
}

/** De uitklappers onder de knop. `sleutel` bepaalt het icoon (zie KastProductPagina). */
export const KAST_UITKLAPPERS: Array<{ sleutel: 'levering' | 'onderhoud' | 'montage' | 'softclose'; titel: string; alineas: string[] }> = [
  {
    sleutel: 'levering',
    titel: 'Levering',
    alineas: [
      `De levertijd is ${KAST_VAST.levertijd}. We bezorgen in Nederland en België.`,
      'De kast komt gedemonteerd, in dozen. Bij het afrekenen kies je zelf de bezorgdag.',
    ],
  },
  {
    sleutel: 'onderhoud',
    titel: 'Reiniging en onderhoud',
    alineas: [
      'De kast is gemaakt van stevig plaatmateriaal met een melamine afwerking. Die kan tegen vocht en is makkelijk schoon te houden.',
      'Afnemen met een zachte, droge of licht vochtige doek is genoeg.',
    ],
  },
  {
    sleutel: 'montage',
    titel: 'Montage',
    alineas: [
      'De kast wordt gedemonteerd geleverd, met een handleiding in de doos. De onderdelen passen met een plug-and-play systeem in elkaar.',
      'Zet de kast waterpas en maak hem vast aan de muur, dan staat hij veilig.',
    ],
  },
  {
    sleutel: 'softclose',
    titel: 'Soft-close systeem?',
    alineas: [
      'Ja. Deuren en lades sluiten zacht en stil: het laatste stukje worden ze afgeremd en trekken ze rustig dicht. Geen dichtslaande deuren in je wasruimte.',
    ],
  },
];

/** De kaarten onder "Materialen & constructie". */
export const KAST_MATERIALEN: Array<{ sleutel: 'kast' | 'pootjes' | 'steunen' | 'greep' | 'gasveer'; titel: string; materiaal: string; tekst: string }> = [
  {
    sleutel: 'kast',
    titel: 'Kastconstructie',
    materiaal: 'Plaatmateriaal, melamine afwerking',
    tekst: 'Stevig genoeg voor het gewicht van een wasmachine. De melamine laag beschermt tegen vocht en dagelijks gebruik.',
  },
  {
    sleutel: 'pootjes',
    titel: 'Antitrilpootjes',
    materiaal: 'Versterkte kunststof',
    tekst: 'Houden de machine op zijn plek en beperken beweging tijdens het wassen. Zo blijft alles stabiel staan.',
  },
  {
    sleutel: 'steunen',
    titel: 'Verstelbare steunen',
    materiaal: 'Versterkte kunststof',
    tekst: 'Vangen kleine oneffenheden in de vloer op en verdelen het gewicht gelijkmatig.',
  },
  {
    sleutel: 'greep',
    titel: 'Handgreep',
    materiaal: 'Massief metaal',
    tekst: 'Ligt stevig en prettig in de hand. Gemaakt om jarenlang elke dag te gebruiken.',
  },
  {
    sleutel: 'gasveer',
    titel: 'Gasveer',
    materiaal: 'Stalen gasveer',
    tekst: 'Laat de klep soepel opengaan en rustig sluiten, zodat hij niet hard dichtvalt.',
  },
];

/** Bedrag voor in een zin: "€744,46". */
const euro = (bedrag: number) => `€${bedrag.toLocaleString('nl-NL', { minimumFractionDigits: Number.isInteger(bedrag) ? 0 : 2, maximumFractionDigits: 2 })}`;
// "Eén machine" wordt midden in een zin "één machine".
const kleineLetter = (tekst: string) => (tekst.startsWith('Eén') ? `één${tekst.slice(3)}` : tekst.charAt(0).toLowerCase() + tekst.slice(1));

/**
 * Veelgestelde vragen bij een kast. De eerste vragen gaan alleen over deze kast:
 * de maten, het draagvermogen, de uitvoering met of zonder zijkasten (`tegenhanger`)
 * en het verschil met het volgende model (`volgende`). Daardoor heeft elke
 * productpagina eigen vragen en antwoorden.
 * Bewust een korte lijst: levertijd, materiaal, montage, garantie en retour staan
 * al elders op de pagina en komen hier niet nog een keer terug.
 */
export function vragenVan(
  kast: KastInfo,
  heeftHogeBovenkast: boolean,
  verwant: { tegenhanger?: KastProduct; volgende?: KastProduct } = {}
): Array<{ vraag: string; antwoord: string }> {
  const naam = korteNaam(kast);
  const eigen: Array<{ vraag: string; antwoord: string }> = [];
  const { tegenhanger, volgende } = verwant;
  if (tegenhanger) {
    const andere = korteNaam(tegenhanger.kast);
    eigen.push(
      kast.plus
        ? {
            vraag: `Is de ${naam} er ook zonder zijkasten?`,
            antwoord: `Ja, dat is de ${andere}. Die is ${tegenhanger.kast.breedte} breed in plaats van ${kast.breedte} en kost ${euro(tegenhanger.price)}.`,
          }
        : {
            vraag: `Is de ${naam} er ook met extra zijkasten?`,
            antwoord: `Ja, dat is de ${andere}. Die is ${tegenhanger.kast.breedte} breed in plaats van ${kast.breedte} en kost ${euro(tegenhanger.price)}. Op de zijkasten hoort een aanrechtblad; dat wordt niet meegeleverd.`,
          }
    );
  }
  if (volgende) {
    const andere = korteNaam(volgende.kast);
    eigen.push({
      vraag: `Wat is het verschil tussen de ${naam} en de ${andere}?`,
      antwoord:
        `De ${naam} (${kast.afmeting.replace(' (BxH)', '')}): ${kleineLetter(kast.tagline)}. ` +
        `De ${andere} (${volgende.kast.afmeting.replace(' (BxH)', '')}): ${kleineLetter(volgende.kast.tagline)}.`,
    });
  }
  return [
    {
      vraag: `Wat zijn de afmetingen van de ${naam}?`,
      antwoord:
        `De kast is ${kast.breedte} breed, ${kast.hoogte} hoog en ${kast.diepte} diep.` +
        (heeftHogeBovenkast ? ` Met de extra hoge bovenkast wordt hij ${HOOG_EXTRA_CM} cm hoger.` : ''),
    },
    ...eigen,
    {
      vraag: 'Hoe zwaar mag mijn wasmachine zijn?',
      antwoord: `Deze kast draagt ${kast.draagvermogen}. De Dubbel-kasten dragen 240 kg, de Enkel- en Stapel-kasten 120 kg.`,
    },
    {
      vraag: 'Moet de kast aan de muur vast?',
      antwoord: 'Ja. Zet de kast waterpas en maak hem vast aan de muur. Dat is nodig om hem veilig te gebruiken.',
    },
    {
      vraag: 'Kan de wasmachine uit de kast trillen?',
      antwoord: 'De kast heeft een kiepzekering die de machine op zijn plek houdt, ook tijdens het centrifugeren. Antitrilpootjes beperken de beweging.',
    },
    {
      vraag: 'Is er ruimte achter de machine voor leidingen?',
      antwoord: 'Ja, standaard is er 8 cm ruimte achter de machine voor de aan- en afvoer.',
    },
  ];
}

/** "135 cm" of "67,5 cm" als getal. */
const alsGetal = (tekst: string) => parseFloat(tekst.replace(',', '.'));

/**
 * De cijfers van een groep kasten voor in een tekst: hoeveel het er zijn, de smalste
 * en de breedste, de hoogtes, de laagste prijs en het draagvermogen. Teksten die deze
 * getallen gebruiken blijven zo kloppen als het assortiment verandert.
 */
export function kastCijfers(kasten: KastProduct[]) {
  const breedtes = kasten.map(kast => alsGetal(kast.kast.breedte)).filter(waarde => !Number.isNaN(waarde));
  const hoogtes = [...new Set(kasten.map(kast => alsGetal(kast.kast.hoogte)))].filter(waarde => !Number.isNaN(waarde)).sort((a, b) => a - b);
  return {
    aantal: kasten.length,
    smalste: breedtes.length ? Math.min(...breedtes) : 0,
    breedste: breedtes.length ? Math.max(...breedtes) : 0,
    hoogtes,
    vanaf: kasten.length ? Math.min(...kasten.map(kast => kast.price)) : 0,
    draagt: kasten[0]?.kast.draagvermogen ?? '',
  };
}

/** Een maat in centimeters zoals we hem schrijven: 67.5 wordt "67,5". */
export const cmTekst = (waarde: number) => waarde.toLocaleString('nl-NL');
