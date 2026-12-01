#!/usr/bin/env node
// ============================================================
// Kasten importeren
// ------------------------------------------------------------
// Haalt de wasmachinekasten van wasdroom.com op (de openbare productlijst en
// per kast de productpagina voor maten, gewicht en kenmerken) en schrijft ze
// in de indeling van deze winkel naar src/data/kasten.json.
//
//   node scripts/kasten-importeren.mjs            # alles vers ophalen
//   node scripts/kasten-importeren.mjs --map DIR  # werken vanuit een map met
//                                                 # eerder opgehaalde bestanden
//                                                 # (products.json, pp/<handle>.html)
//
// Prijzen, teksten en foto's komen één op één van wasdroom.com. Opnieuw
// draaien werkt de prijzen bij.
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://wasdroom.com';
const UIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'kasten.json');
const AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

const mapIndex = process.argv.indexOf('--map');
const MAP = mapIndex > -1 ? process.argv[mapIndex + 1] : null;

/** Wat op de homepage van wasdroom.com als bestseller staat, staat hier vooraan. */
const BESTSELLERS = [
  'Wasdroom Dubbel 2.0',
  'Wasdroom Dubbel 4.0',
  'Wasdroom Dubbel 1.0',
  'Wasdroom Dubbel 8.0',
  'Wasdroom Stapel 1.0',
  'Wasdroom Dubbel 3.0',
  'Wasdroom Dubbel 6.0',
  'Wasdroom Enkel 4.0',
];

const SERIE_VOLGORDE = ['Dubbel', 'Stapel', 'Enkel'];

async function haal(url, bestand) {
  if (MAP) {
    const lokaal = path.join(MAP, bestand);
    if (fs.existsSync(lokaal)) return fs.readFileSync(lokaal, 'utf8');
  }
  const antwoord = await fetch(url, { headers: { 'User-Agent': AGENT } });
  if (!antwoord.ok) throw new Error(`${url} gaf ${antwoord.status}`);
  const tekst = await antwoord.text();
  if (MAP) {
    const lokaal = path.join(MAP, bestand);
    fs.mkdirSync(path.dirname(lokaal), { recursive: true });
    fs.writeFileSync(lokaal, tekst);
  }
  await new Promise(klaar => setTimeout(klaar, 250));
  return tekst;
}

const ENTITEITEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', euml: 'ë', egrave: 'è', iuml: 'ï', ouml: 'ö', uuml: 'ü', euro: '€', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘' };

function zonderEntiteiten(tekst) {
  return tekst
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (heel, naam) => ENTITEITEN[naam.toLowerCase()] ?? heel);
}

/** HTML naar losse tekstregels. */
function regels(html) {
  const tekst = html
    .replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, '\n');
  return zonderEntiteiten(tekst)
    .split('\n')
    .map(regel => regel.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** "middelen.Je wasmachine" → "middelen. Je wasmachine" */
function netteZin(tekst) {
  return tekst.replace(/([a-zéëï)])([.!?])([A-ZÉ])/g, '$1$2 $3').trim();
}

function slug(titel) {
  return titel
    .toLowerCase()
    .replace(/\+/g, ' plus')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Dezelfde foto staat er bij wasdroom vaak meerdere keren in, met een andere code erachter. */
function fotoSleutel(src) {
  return src
    .split('/').pop()
    .split('?')[0]
    .replace(/_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, '')
    .toLowerCase();
}

/** Niet de foto van 4000 pixels breed laten ophalen; 1600 is ruim genoeg. */
function fotoUrl(src) {
  return `${src}${src.includes('?') ? '&' : '?'}width=1600`;
}

/** Zoals `regels`, maar opmaak binnen een zin (vet, een los plaatje) breekt de regel niet. */
function tekstRegels(html) {
  return regels(
    html
      .replace(/<br[^>]*>/gi, '\n')
      .replace(/<\/?(strong|b|em|i|u|a|span|img|sup|sub)(\s[^>]*)?>/gi, '')
  );
}

function beschrijving(bodyHtml, titel) {
  const alle = tekstRegels(bodyHtml).map(netteZin);
  let tagline = '';
  let letOp;
  const alineas = [];

  for (const regel of alle) {
    if (/^let op/i.test(regel)) { letOp = regel; continue; }
    if (!tagline) {
      // De eerste regel is de naam, soms met de ondertitel er direct achter.
      const zonderNaam = regel.startsWith(titel) ? regel.slice(titel.length).trim() : regel;
      if (regel.startsWith(titel) && !zonderNaam) continue;
      if (zonderNaam.length <= 90) { tagline = zonderNaam; continue; }
    }
    alineas.push(regel);
  }

  // Lange lappen tekst opknippen in alinea's van een paar zinnen.
  const geknipt = [];
  for (const alinea of alineas) {
    // Een zin eindigt op een punt gevolgd door een hoofdletter; "2.0" is geen zinseinde.
    const zinnen = alinea.split(/(?<=[.!?])\s+(?=[A-ZÉ])/);
    if (alinea.length < 320 || zinnen.length < 4) { geknipt.push(alinea); continue; }
    for (let i = 0; i < zinnen.length; i += 2) geknipt.push(zinnen.slice(i, i + 2).join(' ').trim());
  }

  return { tagline, letOp, alineas: geknipt };
}

function specificaties(html) {
  const alle = regels(html);
  const na = label => {
    const index = alle.indexOf(label);
    return index > -1 ? alle[index + 1] : '';
  };
  const kenmerken = [];
  for (const regel of alle) {
    if (!regel.startsWith('✔')) continue;
    const kenmerk = regel.slice(1).trim().replace(/(\d)\.(\d)/g, '$1,$2');
    if (!kenmerken.includes(kenmerk)) kenmerken.push(kenmerk);
  }
  const draag = alle.find(regel => /^\d+ kg draagvermogen/.test(regel));
  const levertijdIndex = alle.indexOf('levertijd');
  return {
    breedte: na('BREEDTE'),
    hoogte: na('HOOGTE'),
    diepte: na('DIEPTE'),
    gewicht: na('GEWICHT'),
    draagvermogen: draag ? draag.match(/^\d+ kg/)[0] : '',
    levertijd: levertijdIndex > 0 ? alle[levertijdIndex - 1] : '',
    kenmerken,
  };
}

function getal(tekst) {
  const waarde = Number(tekst);
  return Number.isFinite(waarde) ? waarde : 0;
}

async function main() {
  const lijst = JSON.parse(await haal(`${SITE}/products.json?limit=250`, 'products.json')).products;
  const kasten = lijst.filter(product => /^Wasdroom (Enkel|Dubbel|Stapel) \d\.0( \+)?$/.test(product.title));
  const nu = new Date().toISOString();
  const producten = [];

  for (const bron of kasten) {
    const [, serie, model, plusTeken] = bron.title.match(/^Wasdroom (Enkel|Dubbel|Stapel) (\d\.0)( \+)?$/);
    const plus = !!plusTeken;
    // Eigen naam en adres van de kast in deze winkel; de naam bij de leverancier staat in `bron`.
    const naam = `Wasmachinekast ${serie} ${model}${plus ? ' +' : ''}`;
    const handle = `wasmachinekast-${serie.toLowerCase()}-${model.replace('.', '-')}${plus ? '-plus' : ''}`;
    const spec = specificaties(await haal(`${SITE}/products/${bron.handle}`, `pp/${bron.handle}.html`));
    const tekst = beschrijving(bron.body_html || '', bron.title);

    const fotos = [];
    const plek = new Map(); // sleutel van de foto -> plek in `fotos`
    // Galerij per uitvoering. Bij Wasdroom begint elke uitvoering met haar eigen foto; alle foto's
    // daarna, tot aan de foto van de volgende uitvoering, horen bij die uitvoering. Dubbele foto's
    // staan maar één keer in `fotos`; de galerij verwijst er met het volgnummer naar.
    const galerij = new Map(); // id van de variant -> plekken in `fotos`
    let huidige = [];
    for (const foto of bron.images || []) {
      const sleutel = fotoSleutel(foto.src);
      if (!plek.has(sleutel)) {
        plek.set(sleutel, fotos.length);
        fotos.push({ url: fotoUrl(foto.src), altText: naam, width: foto.width, height: foto.height });
      }
      if ((foto.variant_ids || []).length > 0) huidige = foto.variant_ids;
      for (const id of huidige) {
        const lijst = galerij.get(id) || [];
        if (!lijst.includes(plek.get(sleutel))) lijst.push(plek.get(sleutel));
        galerij.set(id, lijst);
      }
    }

    const optieNamen = (bron.options || []).map(optie => optie.name);
    const varianten = (bron.variants || []).map(variant => {
      const foto = variant.featured_image?.src ? fotoUrl(variant.featured_image.src) : null;
      // De foto van de variant moet ook in de galerij staan, anders kan de pagina er niet naartoe springen.
      if (foto && !fotos.some(f => f.url === foto)) fotos.push({ url: foto, altText: `${naam}, ${variant.title}` });
      return {
        id: `gid://shopify/ProductVariant/${variant.id}`,
        title: variant.title,
        price: getal(variant.price),
        compareAtPrice: variant.compare_at_price ? getal(variant.compare_at_price) : null,
        available: variant.available !== false,
        sku: variant.sku || undefined,
        selectedOptions: optieNamen
          .map((naam, index) => ({ name: naam, value: variant[`option${index + 1}`] }))
          .filter(optie => optie.value),
        image: foto ? { url: foto, altText: `${naam}, ${variant.title}` } : null,
        // De foto's van deze uitvoering, als volgnummers in `images` van het product.
        fotos: galerij.get(variant.id) || [],
      };
    });

    const goedkoopste = [...varianten].sort((a, b) => a.price - b.price)[0];
    const afmeting = `${spec.breedte.replace(' cm', '')} x ${spec.hoogte.replace(' cm', '')} cm (BxH)`;

    producten.push({
      id: `kast_${bron.id}`,
      handle,
      name: naam,
      bron: { naam: bron.title, handle: bron.handle },
      description: tekst.tagline || tekst.alineas[0] || '',
      descriptionHtml: tekst.alineas.map(alinea => `<p>${alinea}</p>`).join(''),
      price: goedkoopste?.price ?? 0,
      compareAtPrice: goedkoopste?.compareAtPrice ?? null,
      currency: 'EUR',
      category: 'Wasmachinekast',
      productType: 'Wasmachinekast',
      vendor: 'Wasdroom',
      tags: ['wasmachinekast', `serie-${serie.toLowerCase()}`, plus ? 'plus' : 'standaard'],
      image: fotos[0]?.url || '',
      images: fotos,
      stock: 10,
      rating: 0,
      reviews: 0,
      variants: varianten,
      options: (bron.options || []).map(optie => ({ name: optie.name, values: optie.values })),
      kast: {
        serie,
        model,
        plus,
        tagline: tekst.tagline,
        ...(tekst.letOp ? { letOp: tekst.letOp } : {}),
        beschrijving: tekst.alineas,
        afmeting,
        breedte: spec.breedte,
        hoogte: spec.hoogte,
        diepte: spec.diepte,
        gewicht: spec.gewicht,
        draagvermogen: spec.draagvermogen,
        levertijd: spec.levertijd,
        kenmerken: spec.kenmerken,
      },
      seo: {
        title: naam,
        description: tekst.alineas[0] || tekst.tagline,
      },
      createdAt: nu,
      updatedAt: nu,
      source: 'manual',
    });
  }

  const rang = product => {
    const best = BESTSELLERS.indexOf(product.bron.naam);
    if (best > -1) return best;
    const serie = SERIE_VOLGORDE.indexOf(product.kast.serie);
    return 100 + (product.kast.plus ? 1000 : 0) + serie * 10 + Number(product.kast.model[0]);
  };
  producten.sort((a, b) => rang(a) - rang(b));

  fs.mkdirSync(path.dirname(UIT), { recursive: true });
  fs.writeFileSync(UIT, JSON.stringify(producten, null, 1) + '\n');

  console.log(`${producten.length} kasten naar ${path.relative(process.cwd(), UIT)}`);
  for (const product of producten) {
    const k = product.kast;
    console.log(
      ` ${product.name.padEnd(24)} ${product.handle.padEnd(30)} €${String(product.price).padEnd(8)} was €${String(product.compareAtPrice ?? '-').padEnd(6)} ` +
      `${k.afmeting.padEnd(22)} ${product.variants.length} var ${product.images.length} foto's | ${k.tagline}`
    );
  }
}

main().catch(fout => {
  console.error(fout);
  process.exit(1);
});
