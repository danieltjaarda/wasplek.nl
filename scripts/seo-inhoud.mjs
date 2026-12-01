// Inhoudelijke controle voor zoekmachines: per pagina de koppenstructuur (één h1, geen sprongen,
// geen dubbele koppen), de hoeveelheid lopende tekst, dubbele titels/omschrijvingen/h1's en
// lopende tekst die op meerdere pagina's letterlijk hetzelfde is.
//
// Gebruik (de site moet draaien; de pagina's komen uit de sitemap):
//   node scripts/seo-inhoud.mjs                      overzicht van alle pagina's
//   node scripts/seo-inhoud.mjs --koppen / /contact  de koppen van de genoemde pagina's
//   KRUIP_BASIS=http://localhost:3701 node scripts/seo-inhoud.mjs
const BASIS = process.env.KRUIP_BASIS || 'http://localhost:3700';
const ontcijfer = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const xml = await (await fetch(BASIS + '/sitemap.xml')).text();
const paden = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(/^https?:\/\/[^/]+/, '') || '/');
const alleenKoppen = process.argv.includes('--koppen');
const gevraagd = process.argv.slice(2).filter(a => a.startsWith('/'));
const paginas = [];
for (const pad of (gevraagd.length ? gevraagd : paden)) {
  const html = await (await fetch(BASIS + pad)).text();
  const head = html.slice(0, html.indexOf('</head>'));
  const titel = ontcijfer((head.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  const omschrijving = ontcijfer((head.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  const hoofd = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  const schoon = hoofd.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ');
  const koppen = [...schoon.matchAll(/<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => ({ niveau: Number(m[1][1]), tekst: ontcijfer(m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) }));
  const tekst = ontcijfer(schoon.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).trim();
  const woorden = tekst.split(' ').filter(w => w.length > 1);
  // alinea's: lopende tekst van minstens 12 woorden
  const alineas = [...schoon.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m => ontcijfer(m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())).filter(a => a.split(' ').length >= 12);
  const links = [...schoon.matchAll(/<a\b[^>]*href="(\/[^"#?]*)/g)].map(m => m[1]);
  paginas.push({ pad, titel, omschrijving, koppen, woorden, tekst, alineas, links: [...new Set(links)] });
}
const problemen = [];
for (const p of paginas) {
  const h1 = p.koppen.filter(k => k.niveau === 1);
  const fout = [];
  if (h1.length !== 1) fout.push(`h1: ${h1.length}`);
  let vorige = 0; for (const k of p.koppen) { if (k.niveau > vorige + 1 && vorige !== 0) fout.push(`sprong h${vorige}->h${k.niveau} bij "${k.tekst.slice(0, 30)}"`); if (!k.tekst) fout.push(`lege h${k.niveau}`); vorige = k.niveau; }
  if (p.koppen.length && p.koppen[0].niveau !== 1) fout.push(`eerste kop is h${p.koppen[0].niveau}`);
  const dubbel = p.koppen.map(k => k.tekst).filter((t, i, a) => t && a.indexOf(t) !== i);
  if (dubbel.length) fout.push(`dubbele koppen: ${[...new Set(dubbel)].slice(0, 4).join(' | ')}`);
  const alineaWoorden = p.alineas.join(' ').split(' ').length;
  p.alineaWoorden = alineaWoorden; p.fout = fout;
  if (alleenKoppen || gevraagd.length) { console.log(`\n${p.pad}  — "${p.titel}"  (${p.woorden.length} woorden, ${p.alineas.length} alinea's = ${alineaWoorden} woorden lopende tekst)`); for (const k of p.koppen) console.log(`${'  '.repeat(k.niveau)}h${k.niveau} ${k.tekst.slice(0, 90)}`); if (fout.length) console.log('   ! ' + fout.join(' · ')); }
}
if (!gevraagd.length) {
  console.log('\n=== per pagina: woorden in het hoofddeel / lopende tekst / koppen / opmerkingen');
  for (const p of paginas) console.log(`${p.pad.padEnd(46)} ${String(p.woorden.length).padStart(5)} w  ${String(p.alineaWoorden).padStart(4)} lopend  h1:"${(p.koppen.find(k => k.niveau === 1)?.tekst || '-').slice(0, 34)}"  h2:${p.koppen.filter(k => k.niveau === 2).length} h3:${p.koppen.filter(k => k.niveau === 3).length}${p.fout.length ? '  ! ' + p.fout.join(' · ').slice(0, 120) : ''}`);
  const dubbel = (veld, naam) => { const groep = {}; for (const p of paginas) { const w = veld(p); if (w) (groep[w] = groep[w] || []).push(p.pad); } const d = Object.entries(groep).filter(([, v]) => v.length > 1); console.log(`\n=== dubbele ${naam}: ${d.length}`); d.slice(0, 8).forEach(([w, v]) => console.log(`  "${w.slice(0, 70)}" -> ${v.slice(0, 5).join(', ')}${v.length > 5 ? ' …' : ''}`)); };
  dubbel(p => p.titel, 'titels'); dubbel(p => p.omschrijving, 'omschrijvingen'); dubbel(p => p.koppen.find(k => k.niveau === 1)?.tekst, 'h1-koppen');
  // overlap: welk deel van de alinea's van een pagina komt letterlijk ook op andere pagina's voor
  const waar = {}; for (const p of paginas) for (const a of new Set(p.alineas)) (waar[a] = waar[a] || []).push(p.pad);
  console.log('\n=== lopende tekst die op meerdere pagina\'s letterlijk hetzelfde is (aantal pagina\'s, begin van de alinea)');
  Object.entries(waar).filter(([, v]) => v.length > 3).sort((a, b) => b[1].length - a[1].length).slice(0, 25).forEach(([a, v]) => console.log(`  ${String(v.length).padStart(3)}x  ${a.slice(0, 110)}`));
  console.log('\n=== aandeel eigen (unieke) lopende tekst per soort pagina');
  for (const p of paginas) { const uniek = p.alineas.filter(a => waar[a].length === 1); p.uniekeWoorden = uniek.join(' ').split(' ').filter(Boolean).length; }
  for (const p of paginas.filter(p => !p.pad.startsWith('/products/') || /dubbel-2-0$|enkel-1-0$|stapel-1-0-plus$/.test(p.pad))) console.log(`  ${p.pad.padEnd(46)} uniek: ${String(p.uniekeWoorden).padStart(4)} van ${p.alineaWoorden} woorden lopende tekst`);
  const prod = paginas.filter(p => p.pad.startsWith('/products/'));
  console.log(`  productpagina's gemiddeld: ${Math.round(prod.reduce((s, p) => s + p.uniekeWoorden, 0) / prod.length)} unieke woorden van ${Math.round(prod.reduce((s, p) => s + p.alineaWoorden, 0) / prod.length)}`);
}
