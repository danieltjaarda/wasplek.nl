import { NextResponse } from 'next/server';
import { SITE } from '@/lib/site';
import { getStorefrontProducts } from '@/lib/storefrontData';
import { isKast } from '@/lib/kast';
import { HOOG_EXTRA_CM, OPTIE_GREEP, OPTIE_HOOG, OPTIE_KLEUR, galerijVan } from '@/lib/kastPagina';
import { calculateShipping, isDeskByMeta } from '@/lib/shipping';
import { isVariantAvailable } from '@/lib/variantSelection';
import type { KastInfo, Product, ProductVariant } from '@/types';

// ============================================================
// Productfeed voor Google Merchant Center
// ------------------------------------------------------------
// Adres: /api/google-feed (RSS 2.0 met de g:-velden van Google).
// Elke uitvoering van een product is één regel. De feed gebruikt dezelfde
// gegevens als de productpagina, zodat prijs, foto en voorraad altijd gelijk
// zijn aan wat de bezoeker ziet. Daar let Google op:
//  - de prijs is die van de uitvoering zelf (de extra hoge bovenkast is duurder);
//  - de link opent precies die uitvoering (?variant=...), met die prijs erop;
//  - alleen de echte verkoopprijs, geen doorgestreepte prijs: een oude prijs
//    mag pas in de feed als die werkelijk 30 dagen is gevraagd.
// De kasten hebben geen EAN en zijn van het eigen merk: identifier_exists = no.
// ============================================================

export const dynamic = 'force-dynamic';

// Categorieën uit de lijst van Google (taxonomy-with-ids, nagekeken op 1 december 2026).
const CATEGORIE_KAST = '5938'; // Furniture > Cabinets & Storage > Storage Cabinets & Lockers
const CATEGORIE_BUREAU = '4191'; // Furniture > Office Furniture > Desks

/** Landen waar we bezorgen. */
const LANDEN = ['NL', 'BE'];
/** Zoveel extra foto's gaan er per uitvoering mee (Google staat er tien toe). */
const EXTRA_FOTOS = 5;

/** Tekst veilig in XML zetten (voor de kop van de feed). */
const xml = (tekst: string) =>
  tekst.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

/** Tekst als CDATA, zodat ook & en < erin mogen; de feed-controle in het beheer leest dit formaat. */
const cdata = (tekst: string) => `<![CDATA[${tekst.replace(/]]>/g, ']]]]><![CDATA[>').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')}]]>`;

/** Eén veld; lege waarden komen niet in de feed. */
const veld = (naam: string, waarde?: string | number | null) =>
  waarde === undefined || waarde === null || waarde === '' ? '' : `\n      <${naam}>${cdata(String(waarde))}</${naam}>`;

/** Het nummer aan het eind van een id ("gid://shopify/ProductVariant/123" -> "123"). */
const kortId = (id: string) => id.split('/').pop() || id;

/** "67,5 cm" -> 67.5 */
const getal = (tekst?: string) => {
  const waarde = parseFloat((tekst || '').replace(',', '.'));
  return Number.isNaN(waarde) ? undefined : waarde;
};

/** Een maat zoals Google hem wil: "67.5 cm". */
const maat = (waarde: number | undefined, eenheid: string) => (waarde === undefined ? undefined : `${waarde} ${eenheid}`);

const bedrag = (waarde: number) => `${waarde.toFixed(2)} EUR`;

const keuze = (variant: ProductVariant, optie: string) => variant.selectedOptions?.find(gekozen => gekozen.name === optie)?.value;

/** Waar de kast voor is, voor in de titel. */
function waarvoor(kast: KastInfo): string {
  const basis =
    kast.serie === 'Dubbel' ? 'voor wasmachine en droger' : kast.serie === 'Stapel' ? 'voor wasmachine en droger op elkaar' : 'voor één machine';
  return kast.plus ? `${basis}, met zijkasten` : basis;
}

/** De regel(s) met verzendkosten: gelijk aan wat de winkelwagen rekent. */
function verzending(product: Product, prijs: number): string {
  const kosten = calculateShipping([{ productName: product.name, handle: product.handle }], prijs);
  return LANDEN.map(
    land => `
      <g:shipping>
        <g:country>${land}</g:country>
        <g:service>Bezorging</g:service>
        <g:price>${bedrag(kosten)}</g:price>
      </g:shipping>`
  ).join('');
}

/** Eén uitvoering van een wasmachinekast. */
function kastRegel(product: Product & { kast: KastInfo }, variant: ProductVariant): string {
  const { kast } = product;
  const id = kortId(variant.id);
  const pad = `${SITE.url}/products/${product.handle}`;
  const kleur = keuze(variant, OPTIE_KLEUR);
  const greep = keuze(variant, OPTIE_GREEP);
  const hoog = keuze(variant, OPTIE_HOOG) === 'Ja';

  const breedte = getal(kast.breedte);
  const basisHoogte = getal(kast.hoogte);
  const hoogte = basisHoogte === undefined ? undefined : basisHoogte + (hoog ? HOOG_EXTRA_CM : 0);
  const diepte = getal(kast.diepte);
  const cm = (waarde?: number) => (waarde === undefined ? '' : waarde.toLocaleString('nl-NL'));

  const titel = [
    `${product.name} ${waarvoor(kast)}`,
    kleur?.toLowerCase(),
    greep ? `greep ${greep.toLowerCase()}` : undefined,
    hoog ? 'extra hoge bovenkast' : undefined,
    breedte !== undefined && hoogte !== undefined ? `${cm(breedte)} x ${cm(hoogte)} cm` : undefined,
  ]
    .filter(Boolean)
    .join(', ')
    .slice(0, 150);

  const omschrijving = [
    kast.tagline ? `${kast.tagline}.` : '',
    ...kast.beschrijving,
    breedte !== undefined && hoogte !== undefined && diepte !== undefined
      ? `Afmetingen: ${cm(breedte)} x ${cm(hoogte)} x ${cm(diepte)} cm (breedte x hoogte x diepte)${hoog ? ', met de extra hoge bovenkast' : ''}.`
      : '',
    `Draagvermogen ${kast.draagvermogen}.`,
    kleur ? `Kleur: ${kleur.toLowerCase()}.` : '',
    greep ? `Handgrepen: ${greep.toLowerCase()}.` : '',
    'Gemaakt van plaatmateriaal met een melamine afwerking, met soft-close deuren en lades, antitrilpootjes en een kiepzekering. 10 jaar garantie.',
    kast.letOp || '',
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 5000);

  const fotos = galerijVan(product, variant).map(foto => foto.url);

  return `
    <item>${veld('g:id', id)}${veld('g:item_group_id', product.id)}${veld('title', titel)}${veld('description', omschrijving)}${veld(
      'link',
      `${pad}?variant=${id}`
    )}${veld('g:canonical_link', pad)}${veld('g:image_link', fotos[0] || product.image)}${fotos
      .slice(1, 1 + EXTRA_FOTOS)
      .map(foto => veld('g:additional_image_link', foto))
      .join('')}${veld('g:availability', isVariantAvailable(variant) ? 'in_stock' : 'out_of_stock')}${veld('g:price', bedrag(variant.price))}${veld(
      'g:condition',
      'new'
    )}${veld('g:brand', SITE.naam)}${veld('g:identifier_exists', 'no')}${veld('g:google_product_category', CATEGORIE_KAST)}${veld(
      'g:product_type',
      `Wasmachinekasten > ${kast.serie}-serie`
    )}${veld('g:color', kleur)}${veld('g:material', 'Plaatmateriaal met melamine afwerking')}${veld('g:product_width', maat(breedte, 'cm'))}${veld(
      'g:product_height',
      maat(hoogte, 'cm')
    )}${veld('g:product_length', maat(diepte, 'cm'))}${veld('g:product_weight', maat(getal(kast.gewicht), 'kg'))}${veld(
      'g:custom_label_0',
      kast.serie.toLowerCase()
    )}${veld('g:custom_label_1', kast.plus ? 'met zijkasten' : 'zonder zijkasten')}${verzending(product, variant.price)}
    </item>`;
}

/** Een ander product (bijvoorbeeld een bureau): de gegevens zoals ze in de winkel staan. */
function gewoneRegel(product: Product, variant: ProductVariant | null): string {
  const pad = `${SITE.url}/products/${product.handle}`;
  const id = variant ? kortId(variant.id) : product.id;
  const prijs = variant?.price ?? product.price;
  const leverbaar = variant ? isVariantAvailable(variant) : (product.variants || []).length === 0;
  const naamVariant = variant && variant.title !== 'Default Title' ? ` - ${variant.title}` : '';
  const fotos = galerijVan(product, variant).map(foto => foto.url);
  const bureau = isDeskByMeta({ name: product.name, handle: product.handle, category: product.category });
  const kleur = variant?.selectedOptions?.find(gekozen => /kleur|color/i.test(gekozen.name))?.value;
  const grootte = variant?.selectedOptions?.find(gekozen => /grootte|size|maat/i.test(gekozen.name))?.value;

  return `
    <item>${veld('g:id', id)}${variant ? veld('g:item_group_id', product.id) : ''}${veld('title', `${product.name}${naamVariant}`.slice(0, 150))}${veld(
      'description',
      (product.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 5000)
    )}${veld('link', variant ? `${pad}?variant=${id}` : pad)}${veld('g:canonical_link', pad)}${veld('g:image_link', fotos[0] || product.image)}${fotos
      .slice(1, 1 + EXTRA_FOTOS)
      .map(foto => veld('g:additional_image_link', foto))
      .join('')}${veld('g:availability', leverbaar ? 'in_stock' : 'out_of_stock')}${veld('g:price', bedrag(prijs))}${veld('g:condition', 'new')}${veld(
      'g:brand',
      SITE.naam
    )}${veld('g:identifier_exists', 'no')}${bureau ? veld('g:google_product_category', CATEGORIE_BUREAU) : ''}${veld('g:product_type', product.category)}${veld(
      'g:color',
      kleur
    )}${veld('g:size', grootte)}${bureau ? veld('g:custom_label_0', 'bureau') : ''}${verzending(product, prijs)}
    </item>`;
}

export async function GET() {
  try {
    const producten = (await getStorefrontProducts()).filter(product => !!product.handle);

    const regels = producten.flatMap(product => {
      const varianten = product.variants || [];
      if (isKast(product)) return varianten.map(variant => kastRegel(product, variant));
      return varianten.length > 0 ? varianten.map(variant => gewoneRegel(product, variant)) : [gewoneRegel(product, null)];
    });

    const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${xml(`${SITE.naam} - Wasmachinekasten`)}</title>
    <link>${xml(SITE.url)}</link>
    <description>${xml(SITE.omschrijving)}</description>${regels.join('')}
  </channel>
</rss>`;

    return new NextResponse(feed, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Productfeed maken mislukt:', error);
    return NextResponse.json({ error: 'Failed to generate feed' }, { status: 500 });
  }
}
