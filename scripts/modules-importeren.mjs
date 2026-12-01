#!/usr/bin/env node
// ============================================================
// Onderdelen voor de samensteller importeren
// ------------------------------------------------------------
// De samensteller bouwt een combinatie uit losse onderdelen: onderkasten
// (soms met machine) en bovenkasten. Dit script haalt die onderdelen op bij
// wasdroom.com (de lijst van hun samensteller, plus prijzen uit de openbare
// productlijst), zet de afbeeldingen in public/kasten/modules/ en schrijft
// src/data/kast-modules.json.
//
//   node scripts/modules-importeren.mjs            # alles vers ophalen
//   node scripts/modules-importeren.mjs --map DIR  # werken vanuit eerder opgehaalde
//                                                  # bestanden (samenstellen.html,
//                                                  # modules.json, products.json)
//
// Opnieuw draaien werkt de prijzen bij.
// ============================================================

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.resolve('package.json'));
const sharp = require('sharp');

const SITE = 'https://wasdroom.com';
const UIT = 'src/data/kast-modules.json';
const BEELDEN = 'public/kasten/modules';
const AGENT = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

const mapIndex = process.argv.indexOf('--map');
const MAP = mapIndex > -1 ? process.argv[mapIndex + 1] : null;

// Wat elk onderdeel is, in gewone woorden. De fabrikant gebruikt alleen codes.
const NAMEN = {
  WDLT: ['Stapelkast', 'Wasmachine en droger boven elkaar'],
  WDS: ['Wasmachinekast', 'Eén machine op werkhoogte, met lade en deurtjes eronder'],
  WDO50: ['Open kast', 'Hoge kast met open vakken'],
  WDG50: ['Hoge kast', 'Hoge kast met één deur'],
  WDSP: ['Onderkast met deur', 'Lage kast; het aanrechtblad wordt niet meegeleverd'],
  WDUS: ['Onderkast met lades', 'Lage kast met drie lades; het aanrechtblad wordt niet meegeleverd'],
  WDA68H: ['Hoge bovenkast', 'Bovenkast van 76 cm hoog'],
  WDA68: ['Bovenkast', 'Bovenkast van 38 cm hoog'],
  WDA50H: ['Hoge bovenkast', 'Bovenkast van 76 cm hoog'],
  WDA50: ['Bovenkast', 'Bovenkast van 38 cm hoog'],
};

const KLEUR = { white: 'wit', dark: 'antraciet' };
const GREEP = { dark: 'zwart', light: 'zilver' };

async function haal(url, bestand, binair = false) {
  if (MAP) {
    const lokaal = path.join(MAP, bestand);
    if (fs.existsSync(lokaal)) return binair ? fs.readFileSync(lokaal) : fs.readFileSync(lokaal, 'utf8');
  }
  const antwoord = await fetch(url, { headers: { 'User-Agent': AGENT } });
  if (!antwoord.ok) throw new Error(`${url} gaf ${antwoord.status}`);
  const data = binair ? Buffer.from(await antwoord.arrayBuffer()) : await antwoord.text();
  if (MAP) {
    const lokaal = path.join(MAP, bestand);
    fs.mkdirSync(path.dirname(lokaal), { recursive: true });
    fs.writeFileSync(lokaal, data);
  }
  await new Promise(klaar => setTimeout(klaar, 200));
  return data;
}

async function main() {
  // Het adres van de onderdelenlijst staat in de pagina van hun samensteller.
  const pagina = await haal(`${SITE}/pages/stel-zelf-samen`, 'samenstellen.html');
  const adres = pagina.match(/data-catalog-url="([^"]+)"/)?.[1];
  if (!adres) throw new Error('adres van de onderdelenlijst niet gevonden');
  const lijst = JSON.parse(await haal(adres.startsWith('//') ? `https:${adres}` : adres, 'modules.json'));
  const producten = JSON.parse(await haal(`${SITE}/products.json?limit=250`, 'products.json')).products;

  const perVariant = new Map();
  for (const product of producten) {
    for (const variant of product.variants) perVariant.set(variant.id, { product, variant });
  }

  fs.mkdirSync(BEELDEN, { recursive: true });
  const beeldPerAdres = new Map();
  const modules = [];

  for (const bron of lijst) {
    const code = bron.title;
    const [naam, uitleg] = NAMEN[code] || [code, ''];
    const uitvoeringen = {};

    for (const [sleutel, gegevens] of Object.entries(bron.variants)) {
      const [kleurBron, greepBron] = sleutel.split('-');
      const kleur = KLEUR[kleurBron];
      const greep = GREEP[greepBron];
      const gevonden = perVariant.get(gegevens.id);
      if (!kleur || !greep || !gevonden) continue;

      // Afbeelding ophalen en verkleinen. Dezelfde afbeelding wordt maar één keer bewaard.
      let foto = beeldPerAdres.get(gegevens.image);
      if (!foto) {
        const naamBestand = `${code.toLowerCase()}-${kleur}-${greep}.webp`;
        const ruw = await haal(gegevens.image, `modules/${code}_${sleutel}.png`, true);
        await sharp(ruw).resize({ height: 1000, withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 95 }).toFile(path.join(BEELDEN, naamBestand));
        foto = `/kasten/modules/${naamBestand}`;
        beeldPerAdres.set(gegevens.image, foto);
      }

      const prijs = Number(gevonden.variant.price);
      const was = gevonden.variant.compare_at_price ? Number(gevonden.variant.compare_at_price) : null;
      uitvoeringen[`${kleur}-${greep}`] = {
        id: `gid://shopify/ProductVariant/${gegevens.id}`,
        sku: gevonden.product.title,
        prijs,
        was: was && was > prijs ? was : null,
        leverbaar: gevonden.variant.available !== false && gegevens.verified !== false,
        foto,
      };
    }

    modules.push({
      code,
      naam,
      uitleg,
      soort: bron.kind === 'top' ? 'boven' : 'onder',
      breedte: Number(bron.width),
      hoogte: Number(bron.height),
      uitvoeringen,
    });
  }

  fs.writeFileSync(UIT, JSON.stringify(modules, null, 1) + '\n');
  console.log(`${modules.length} onderdelen naar ${UIT}, ${beeldPerAdres.size} afbeeldingen in ${BEELDEN}`);
  for (const m of modules) {
    const u = m.uitvoeringen['wit-zwart'];
    console.log(` ${m.code.padEnd(7)} ${m.soort.padEnd(5)} ${String(m.breedte).padStart(2)} x ${String(m.hoogte).padStart(3)} cm  ${m.naam.padEnd(20)} €${u?.prijs ?? '-'}${u?.was ? ` (was €${u.was})` : ''}  uitvoeringen: ${Object.keys(m.uitvoeringen).length}`);
  }
}

main().catch(fout => {
  console.error(fout);
  process.exit(1);
});
