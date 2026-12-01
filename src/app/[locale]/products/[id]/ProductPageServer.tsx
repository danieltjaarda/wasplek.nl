import { notFound } from 'next/navigation';
import { getStorefrontProducts } from '@/lib/storefrontData';
import KastProductPagina from './KastProductPagina';
import KastProductSecties from './KastProductSecties';
import { isKast } from '@/lib/kast';
import { HOOG_EXTRA_CM, OPTIE_HOOG, galerijVan, korteNaam, verwanten, vragenVan } from '@/lib/kastPagina';
import JsonLd from '@/components/JsonLd';
import { inkorten, kruimelSchema, productSchema, vragenSchema } from '@/lib/seo';
import { isVariantAvailable } from '@/lib/variantSelection';

// De productgegevens worden op de server opgehaald en met de pagina
// meegestuurd. De bezoeker krijgt daardoor meteen de volledige pagina met de
// juiste foto, in plaats van een leeg laadscherm dat pas gevuld wordt nadat
// alle scripts zijn geladen en de browser de gegevens zelf heeft opgehaald.
//
// `variantId` is de variant uit de link (?variant=...). Die komt hier als deel
// van het interne pad binnen (zie next.config.js), zodat ook elke variant zijn
// eigen vooraf klaargezette pagina heeft, met de juiste foto er al in.
export async function renderProductPage(id: string, variantId: string | null) {
  const products = await getStorefrontProducts();

  // Onbekend product: een echte 404. Alleen als de productlijst er is; lukt het
  // ophalen niet, dan probeert de pagina het in de browser nog een keer.
  if (products.length > 0) {
    let decoded = id;
    try {
      decoded = decodeURIComponent(id);
    } catch {
      notFound();
    }
    const known = products.some(
      p => p.handle === decoded || p.id === decoded || p.id === id || (decoded.length > 0 && p.id.includes(decoded))
    );
    if (!known) notFound();
  }

  // Een wasmachinekast heeft een eigen pagina: foto's en koopblok bovenaan, daaronder de secties.
  // De pagina krijgt alleen deze ene kast mee (en van de kasten ernaast wat nodig is), niet de hele catalogus.
  let decoded = id;
  try {
    decoded = decodeURIComponent(id);
  } catch {
    // al afgehandeld hierboven
  }
  const product = products.find(p => p.handle === decoded) || products.find(p => p.id === decoded || p.id === id);
  if (product && isKast(product)) {
    const { upgrades, vergelijk, anderen } = verwanten(product, products.filter(isKast));
    // Gestructureerde gegevens voor zoekmachines: het product met prijs en maten, het kruimelpad
    // en de vragen die onderaan de pagina staan.
    const { kast } = product;
    const naam = korteNaam(kast);
    const pad = `/products/${product.handle}`;
    const eersteVariant = (product.variants || []).find(isVariantAvailable) || product.variants?.[0];
    // De uitvoering die de bezoeker te zien krijgt: die uit de link (?variant=...), anders de eerste
    // die leverbaar is. Prijs, foto's en hoogte in de gegevens voor zoekmachines horen daarbij; de
    // productfeed voor Google linkt naar precies deze uitvoering en verwacht hier dezelfde prijs.
    const uitLink = variantId ? (product.variants || []).find(v => v.id === variantId || v.id.split('/').pop() === variantId) : undefined;
    const getoond = uitLink || eersteVariant;
    const metHoog = !!getoond?.selectedOptions?.some(optie => optie.name === OPTIE_HOOG && optie.value === 'Ja');
    const hoogteGetal = parseFloat(kast.hoogte.replace(',', '.'));
    const heeftHoog = (product.options || []).some(optie => optie.name === OPTIE_HOOG);
    const vragen = vragenVan(kast, heeftHoog, {
      tegenhanger: vergelijk.find(ander => ander.kast.serie === kast.serie && ander.kast.model === kast.model),
      volgende: upgrades[0],
    });
    const schemas = [
      productSchema({
        naam: `Wasmachinekast ${naam}`,
        omschrijving: inkorten([kast.tagline ? `${kast.tagline}.` : '', ...kast.beschrijving].filter(Boolean).join(' '), 480),
        pad,
        aanbodPad: uitLink ? `${pad}?variant=${uitLink.id.split('/').pop()}` : pad,
        sku: getoond?.id.split('/').pop(),
        fotos: galerijVan(product, getoond).slice(0, 5).map(foto => foto.url),
        prijs: getoond?.price ?? product.price,
        leverbaar: getoond ? isVariantAvailable(getoond) : false,
        breedte: kast.breedte,
        hoogte: metHoog && !Number.isNaN(hoogteGetal) ? `${hoogteGetal + HOOG_EXTRA_CM} cm` : kast.hoogte,
        diepte: kast.diepte,
        gewicht: kast.gewicht,
      }),
      kruimelSchema([
        { naam: 'Wasmachinekasten', pad: '/wasmachinekasten' },
        { naam: `${kast.serie}-serie`, pad: `/wasmachinekasten/${kast.serie.toLowerCase()}` },
        { naam, pad },
      ]),
      vragenSchema(vragen),
    ];
    return (
      <div style={{ backgroundColor: '#f6f7f5' }}>
        <JsonLd data={schemas} />
        <KastProductPagina
          product={product}
          initialVariantId={variantId}
          upgrades={upgrades.map(kast => ({ handle: kast.handle as string, naam: korteNaam(kast.kast), prijs: kast.price, foto: kast.image }))}
        />
        <KastProductSecties product={product} vergelijk={vergelijk} anderen={anderen} vragen={vragen} />
      </div>
    );
  }

  // Deze winkel verkoopt alleen wasmachinekasten; een ander product heeft hier geen pagina.
  notFound();
}

/** De producten die vooraf worden klaargezet; de rest volgt bij het eerste bezoek. */
export async function knownProductIds(): Promise<{ id: string }[]> {
  try {
    const products = await getStorefrontProducts();
    return products.filter(p => !!p.handle).map(p => ({ id: p.handle as string }));
  } catch {
    return [];
  }
}
