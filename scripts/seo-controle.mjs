// Controle van de hele site voor zoekmachines en op resten van de vorige winkel.
// Loopt alle pagina's langs (de sitemap, een vaste lijst en alle interne links) en meldt per pagina:
//  - status / doorverwijzing
//  - titel, omschrijving, canoniek adres, robots, Open Graph, aantal h1's, gestructureerde gegevens
//  - woorden van de vorige winkel of over bureaus/stoelen (zichtbare tekst, alt-teksten, meta, JSON-LD)
//  - afbeeldingen en bestanden waar een pagina naar verwijst maar die niet bestaan
//
// Gebruik (de site moet draaien):
//   node scripts/seo-controle.mjs                 tegen http://localhost:3700
//   KRUIP_BASIS=http://localhost:3701 node scripts/seo-controle.mjs --kort
// Het eerlijkst is een productie-build ("next build" en "next start -p 3701"): de ontwikkelserver
// stuurt bestandspaden van deze computer mee, en die tellen dan als "verborgen" treffers.
const BASIS = process.env.KRUIP_BASIS || 'http://localhost:3700';
const VERBODEN = /deskna|bureau(?!blad)|zit-sta|bureaustoel|\bstoel|deskone|deskpro|seatpro|werkplek|kantoor|smartdesk|skrivbord|rhenus|fatbike(?!\.nl B\.V\.)/gi;
const kort = process.argv.includes('--kort');
const vasteRoutes = ['/', '/wasmachinekasten', '/wasmachinekasten/dubbel', '/wasmachinekasten/stapel', '/wasmachinekasten/enkel', '/samenstellen', '/products/wasmachinekast-dubbel-2-0', '/products/wasmachinekast-enkel-7-0-plus', '/products/wasmachinekast-dubbel-2-0?variant=53378593128776', '/products/wasdroom-dubbel-2-0',
  '/contact', '/over-ons', '/zakelijk', '/verzending', '/retourneren', '/algemene-voorwaarden', '/privacy', '/colofon', '/herroepingsrecht', '/checkout', '/order-confirmation',
  '/b2b', '/shipping', '/returns', '/terms',
  '/wasmachine-droger-kast', '/wasmachine-verhoger', '/advies', '/advies/ikea-wasmachinekast', '/advies/bestaat-niet',
  '/blog', '/kortingen', '/quiz', '/montagehandleidingen', '/vergelijking', '/download', '/3d-viewer', '/products', '/shop-alles', '/verstelbare-bureaus', '/bureaustoelen', '/collections/alles', '/klaviyo-test', '/bestaat-niet', '/sitemap.xml', '/robots.txt', '/manifest.webmanifest', '/api/google-feed', '/apple-touch-icon.png', '/favicon.ico', '/og-wasplek.jpg'];
const ontcijfer = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const attr = (tag, naam) => { const m = tag.match(new RegExp(naam + '="([^"]*)"', 'i')); return m ? ontcijfer(m[1]) : null; };
const gezien = new Map(); const wachtrij = [...vasteRoutes];
// adressen uit de sitemap erbij
try { const xml = await (await fetch(BASIS + '/sitemap.xml')).text(); for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) { const pad = m[1].replace(/^https?:\/\/[^/]+/, '') || '/'; if (!wachtrij.includes(pad)) wachtrij.push(pad); } } catch {}
const treffers = (tekst, waar) => { const uit = []; for (const m of tekst.matchAll(VERBODEN)) { const i = m.index; uit.push(`${waar}: …${tekst.slice(Math.max(0, i - 45), i + m[0].length + 45).replace(/\s+/g, ' ')}…`); } return uit; };
while (wachtrij.length) {
  const pad = wachtrij.shift(); if (gezien.has(pad)) continue;
  let antwoord; try { antwoord = await fetch(BASIS + pad, { redirect: 'manual' }); } catch (fout) { gezien.set(pad, { status: 'fout ' + fout.message }); continue; }
  const r = { status: antwoord.status };
  if (antwoord.status >= 300 && antwoord.status < 400) { r.naar = (antwoord.headers.get('location') || '').replace(BASIS, ''); gezien.set(pad, r); continue; }
  const soort = antwoord.headers.get('content-type') || '';
  const tekst = await antwoord.text();
  if (!soort.includes('html')) { r.soort = soort.split(';')[0]; r.lengte = tekst.length; r.verboden = treffers(tekst, 'inhoud').slice(0, 6); r.voorbeeld = tekst.slice(0, 300); gezien.set(pad, r); continue; }
  const head = tekst.slice(0, tekst.indexOf('</head>'));
  r.titel = ontcijfer((head.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
  const metas = [...head.matchAll(/<meta\b[^>]*>/g)].map(m => m[0]);
  const meta = naam => { const t = metas.find(x => new RegExp(`(name|property)="${naam}"`, 'i').test(x)); return t ? attr(t, 'content') : null; };
  r.omschrijving = meta('description'); r.robots = meta('robots'); r.ogTitel = meta('og:title'); r.ogBeeld = meta('og:image'); r.ogUrl = meta('og:url'); r.ogSite = meta('og:site_name'); r.trefwoorden = meta('keywords');
  const can = [...head.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/g)].map(m => attr(m[0], 'href')); r.canoniek = can[0] || null;
  const romp = tekst.slice(tekst.indexOf('<body'));
  // gestructureerde gegevens
  r.jsonld = []; r.jsonldFout = [];
  for (const m of tekst.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) { try { const j = JSON.parse(m[1]); r.jsonld.push([].concat(j).map(x => x['@type']).join('+')); r.jsonldTekst = (r.jsonldTekst || '') + ' ' + m[1]; } catch { r.jsonldFout.push(m[1].slice(0, 80)); } }
  const zichtbaar = ontcijfer(romp.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<noscript[\s\S]*?<\/noscript>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  r.h1 = [...romp.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map(m => ontcijfer(m[1].replace(/<[^>]+>/g, '').trim()));
  const alts = [...romp.matchAll(/<img\b[^>]*>/g)].map(m => attr(m[0], 'alt')).filter(x => x !== null);
  r.zonderAlt = [...romp.matchAll(/<img\b[^>]*>/g)].filter(m => attr(m[0], 'alt') === null).length;
  const adressen = [...romp.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => ontcijfer(m[1]));
  const vlucht = [...tekst.matchAll(/self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g)].map(m => m[1]).join(' ');
  r.verboden = [...treffers(r.titel + ' | ' + (r.omschrijving || '') + ' | ' + (r.trefwoorden || '') + ' | ' + (r.ogTitel || '') + ' ' + (r.ogUrl || '') + ' ' + (r.ogBeeld || '') + ' ' + (r.canoniek || ''), 'meta'), ...treffers(zichtbaar, 'tekst'), ...treffers(alts.join(' | '), 'alt'), ...treffers(adressen.filter(a => !a.startsWith('/_next/')).join(' | '), 'link'), ...treffers(r.jsonldTekst || '', 'json-ld')];
  r.verborgen = (vlucht.match(VERBODEN) || []).length; // in de gegevens die met de pagina meekomen (niet zichtbaar)
  r.bestanden = adressen.filter(a => a.startsWith('/') && !a.startsWith('//') && (/\.(png|jpe?g|webp|svg|ico|json|mp4|mov|webmanifest)(\?|$)/.test(a) || a.startsWith('/_next/image'))).map(a => a.split('#')[0]);
  r.woorden = zichtbaar.split(' ').length; r.grootteKb = Math.round(tekst.length / 1024);
  // interne links volgen
  for (const a of adressen) { if (a.startsWith('/') && !a.startsWith('//') && !a.startsWith('/_next') && !/\.(png|jpe?g|webp|svg|ico|css|js|woff2?|mp4|json|xml|txt)(\?|$)/.test(a) && !a.startsWith('/api/')) { const schoon = a.split('#')[0]; if (schoon && !gezien.has(schoon) && !wachtrij.includes(schoon) && gezien.size + wachtrij.length < 140) wachtrij.push(schoon); } }
  gezien.set(pad, r);
}
// bestanden waar pagina's naar verwijzen
const bestanden = new Set();
for (const r of gezien.values()) for (const a of (r.bestanden || [])) bestanden.add(a);
const kapot = [];
for (const a of bestanden) { try { const antwoord = await fetch(BASIS + a, { method: 'GET', redirect: 'manual' }); if (antwoord.status !== 200) kapot.push(antwoord.status + ' ' + a); } catch (fout) { kapot.push('fout ' + a); } }
let fout = 0;
for (const [pad, r] of gezien) {
  if (r.naar !== undefined) { console.log(`${String(r.status).padEnd(4)} ${pad}  ->  ${r.naar}`); continue; }
  if (r.soort) { console.log(`${String(r.status).padEnd(4)} ${pad}  [${r.soort}, ${r.lengte} tekens]${r.verboden.length ? '  VERBODEN: ' + r.verboden.length : ''}`); if (!kort && r.verboden.length) r.verboden.forEach(v => console.log('       ' + v.slice(0, 190))); continue; }
  const p = []; if (r.status !== 200) p.push('status ' + r.status);
  if (!r.titel) p.push('geen titel'); else if (r.titel.length > 62) p.push(`titel ${r.titel.length} tekens`);
  if (!r.omschrijving) p.push('geen omschrijving'); else if (r.omschrijving.length > 160) p.push(`omschrijving ${r.omschrijving.length} tekens`); else if (r.omschrijving.length < 70) p.push(`omschrijving kort (${r.omschrijving.length})`);
  if (!r.canoniek) p.push('geen canoniek adres'); if (r.h1.length !== 1 && !/noindex/.test(r.robots || '')) p.push(`h1: ${r.h1.length}`); if (r.jsonldFout.length) p.push('json-ld ongeldig'); if (r.zonderAlt) p.push(`${r.zonderAlt} img zonder alt`);
  if (r.verboden.length) p.push(`VERBODEN: ${r.verboden.length}`); if (r.verborgen) p.push(`verborgen: ${r.verborgen}`);
  if (p.length) fout++;
  console.log(`${String(r.status).padEnd(4)} ${pad}\n       titel: ${r.titel} (${r.titel.length})${kort ? '' : `\n       omschr: ${(r.omschrijving || '-').slice(0, 170)} (${(r.omschrijving || '').length})`}\n       canoniek: ${r.canoniek || '-'} | robots: ${r.robots || '-'} | og: ${r.ogUrl || '-'} ${r.ogBeeld ? '[beeld]' : '[geen beeld]'} | h1: ${JSON.stringify(r.h1).slice(0, 90)} | json-ld: ${r.jsonld.join(', ') || '-'} | ${r.grootteKb} kB${p.length ? '\n       ! ' + p.join(' · ') : ''}`);
  if (!kort) r.verboden.slice(0, 5).forEach(v => console.log('         ' + v.slice(0, 190)));
}
console.log(`\nbestanden gecontroleerd: ${bestanden.size}, niet bereikbaar: ${kapot.length}`); kapot.slice(0, 15).forEach(k => console.log('   ' + k));
console.log(`\n${gezien.size} adressen bekeken, ${fout} pagina's met een opmerking`);
