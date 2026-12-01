// Controleert de productfeed: elke regel tegen de catalogus, en een steekproef tegen de productpagina.
//   node scripts/feed-controle.mjs                       (ontwikkelserver op 3700)
//   KRUIP_BASIS=http://localhost:3701 node scripts/feed-controle.mjs
import fs from 'node:fs';
const BASIS = process.env.KRUIP_BASIS || 'http://localhost:3700';
const antwoord = await fetch(BASIS + '/api/google-feed');
const xml = await antwoord.text();
console.log('feed:', antwoord.status, antwoord.headers.get('content-type'), Math.round(xml.length / 1024) + ' kB');

// Is het geldige XML? Eenvoudige controle: elk geopend element wordt gesloten, geen losse & of <.
const zonderInhoud = xml.replace(/<\?xml[^>]*\?>/, '').replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, '');
const stapel = []; let geldig = true;
for (const m of zonderInhoud.matchAll(/<(\/?)([a-zA-Z:_]+)([^>]*)>/g)) {
  if (m[3].endsWith('/')) continue;
  if (m[1]) { if (stapel.pop() !== m[2]) { geldig = false; break; } } else stapel.push(m[2]);
}
const losseEn = (zonderInhoud.match(/&(?!(amp|lt|gt|quot|apos);)/g) || []).length;
console.log('xml in orde:', geldig && stapel.length === 0, '| losse &-tekens:', losseEn);

const ontsnap = t => { const m = t.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/); return m ? m[1] : t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); };
const items = xml.split('<item>').slice(1).map(blok => {
  const veld = naam => { const m = blok.match(new RegExp('<' + naam + '>([\\s\\S]*?)</' + naam + '>')); return m ? ontsnap(m[1]) : undefined; };
  const alle = naam => [...blok.matchAll(new RegExp('<' + naam + '>([\\s\\S]*?)</' + naam + '>', 'g'))].map(m => ontsnap(m[1]));
  return { id: veld('g:id'), groep: veld('g:item_group_id'), titel: veld('title'), omschr: veld('description'), link: veld('link'), canoniek: veld('g:canonical_link'), foto: veld('g:image_link'), extra: alle('g:additional_image_link'), prijs: veld('g:price'), voorraad: veld('g:availability'), merk: veld('g:brand'), cat: veld('g:google_product_category'), soort: veld('g:product_type'), kleur: veld('g:color'), hoogte: veld('g:product_height'), breedte: veld('g:product_width'), landen: alle('g:country'), verzend: [...blok.matchAll(/<g:shipping>[\s\S]*?<g:price>(.*?)<\/g:price>/g)].map(m => m[1]), ident: veld('g:identifier_exists') };
});
const ruw = JSON.parse(fs.readFileSync(new URL('../src/data/kasten.json', import.meta.url), 'utf8'));
const lijst = Array.isArray(ruw) ? ruw : ruw.producten || ruw.products || Object.values(ruw);
const echt = new Map();
for (const p of lijst) for (const v of p.variants || []) echt.set(String(v.id).split('/').pop(), { prijs: v.price, handle: p.handle, opties: Object.fromEntries((v.selectedOptions || []).map(o => [o.name, o.value])), hoogte: p.kast?.hoogte });

const fouten = [];
const meld = (it, wat) => { if (fouten.length < 12) fouten.push(`${it.id} ${wat}`); else fouten.count = (fouten.count || 12) + 1; };
for (const it of items) {
  const e = echt.get(it.id);
  if (!e) { meld(it, 'niet in de catalogus'); continue; }
  if (Math.abs(parseFloat(it.prijs) - e.prijs) > 0.005 || !/^\d+\.\d{2} EUR$/.test(it.prijs)) meld(it, `prijs ${it.prijs} ≠ ${e.prijs}`);
  if (it.link !== `https://wasplek.nl/products/${e.handle}?variant=${it.id}`) meld(it, 'link ' + it.link);
  if (it.canoniek !== `https://wasplek.nl/products/${e.handle}`) meld(it, 'canoniek ' + it.canoniek);
  if (!it.titel || it.titel.length > 150 || /\/ (Ja|Nee)|undefined|null/.test(it.titel)) meld(it, 'titel ' + it.titel);
  if (!it.omschr || it.omschr.length < 200 || /undefined|null|<[a-z]/.test(it.omschr)) meld(it, 'omschrijving ' + (it.omschr || '').length);
  if (!/^https:\/\//.test(it.foto || '')) meld(it, 'foto ' + it.foto);
  if (!['in_stock', 'out_of_stock'].includes(it.voorraad)) meld(it, 'voorraad ' + it.voorraad);
  if (it.cat !== '5938') meld(it, 'categorie ' + it.cat);
  if (it.merk !== 'Wasplek' || it.ident !== 'no') meld(it, 'merk/identifier');
  if (it.kleur !== e.opties['Kleur']) meld(it, `kleur ${it.kleur} ≠ ${e.opties['Kleur']}`);
  const verwachtHoog = parseFloat(e.hoogte.replace(',', '.')) + (e.opties['Extra hoge bovenkast'] === 'Ja' ? 38 : 0);
  if (it.hoogte !== `${verwachtHoog} cm`) meld(it, `hoogte ${it.hoogte} ≠ ${verwachtHoog}`);
  if (e.opties['Extra hoge bovenkast'] === 'Ja' && !/extra hoge bovenkast/.test(it.titel)) meld(it, 'titel zonder extra hoog');
  if (it.landen.join() !== 'NL,BE' || it.verzend.some(v => v !== '0.00 EUR')) meld(it, 'verzending ' + it.landen + ' ' + it.verzend);
}
console.log('regels:', items.length, 'van', echt.size, 'uitvoeringen | producten:', new Set(items.map(i => i.groep)).size, '| unieke ids:', new Set(items.map(i => i.id)).size, '| unieke titels:', new Set(items.map(i => i.titel)).size);
console.log('fouten:', fouten.length ? fouten.concat(fouten.count ? ['… totaal ' + fouten.count] : []) : 'geen');
console.log('titel: langste', Math.max(...items.map(i => i.titel.length)), 'tekens | omschrijving:', Math.min(...items.map(i => i.omschr.length)), 'tot', Math.max(...items.map(i => i.omschr.length)), 'tekens | extra foto\'s per regel:', Math.min(...items.map(i => i.extra.length)), 'tot', Math.max(...items.map(i => i.extra.length)));
for (const i of [0, 1, 5, 100, 223]) if (items[i]) console.log('  ·', items[i].titel, '|', items[i].prijs);
console.log('\nvoorbeeld omschrijving:\n ', items[1].omschr);

// Steekproef: klopt de prijs op de pagina (gegevens voor zoekmachines) met de feed?
const steek = [items[0], items[1], items[7], items[50], items[101], items[150], items[201], items[223]].filter(Boolean);
let ok = 0;
for (const it of steek) {
  const pagina = await (await fetch(it.link.replace('https://wasplek.nl', BASIS))).text();
  const blokken = [...pagina.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m => { try { const j = JSON.parse(m[1]); return Array.isArray(j) ? j : [j]; } catch { return []; } });
  const product = blokken.flatMap(b => b['@graph'] || [b]).find(b => b['@type'] === 'Product');
  const prijsPagina = product?.offers?.price;
  const zichtbaar = (pagina.match(/class="text-3xl font-bold text-gray-900">(?:<!-- -->)?€([\d.,]+)/) || [])[1];
  const goed = prijsPagina === parseFloat(it.prijs).toFixed(2) && product?.sku === it.id && product?.offers?.url === it.link;
  if (goed) ok++; else console.log('  AFWIJKING', it.id, 'feed', it.prijs, '| pagina', prijsPagina, '| sku', product?.sku, '| url', product?.offers?.url);
  if (it === steek[1]) console.log('\nsteekproef', it.titel, '\n  feed', it.prijs, '| gegevens op de pagina', prijsPagina, '| zichtbaar €' + zichtbaar, '| hoogte', product?.height?.value, '| foto gelijk:', product?.image?.[0] === it.foto);
}
console.log('prijs op de pagina gelijk aan de feed:', ok, 'van', steek.length);
