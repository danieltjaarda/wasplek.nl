// Loopt pagina's af (desktop en telefoon) en meldt tekst die grijs is, half doorzichtig
// is of slecht leesbaar is op zijn achtergrond. Regel van Daniel: tekst is altijd zwart
// (wit op een donker vlak). Witte tekst op een foto en gekleurde accenten worden ook
// gemeld als "contrast"; die zijn bewust zo.
//   node scripts/kleur-controle.mjs [pad ...]     (zonder paden: de vaste lijst)
//   KRUIP_BASIS=http://localhost:3701 node scripts/kleur-controle.mjs
import { createRequire } from 'node:module';
const require = createRequire(new URL('../package.json', import.meta.url));
const { chromium } = require('playwright-core');
const BASIS = process.env.KRUIP_BASIS || 'http://localhost:3700';
const VAST = ['/', '/wasmachinekasten', '/wasmachinekasten/dubbel', '/wasmachinekasten/stapel', '/wasmachinekasten/enkel',
  '/products/wasmachinekast-dubbel-2-0', '/products/wasmachinekast-enkel-4-0', '/products/wasmachinekast-stapel-1-0',
  '/samenstellen', '/wasmachine-droger-kast', '/wasmachine-verhoger', '/advies', '/advies/ikea-wasmachinekast', '/advies/afmetingen-wasmachine',
  '/advies/wasmachine-en-droger-op-1-groep', '/contact', '/verzending', '/retourneren', '/algemene-voorwaarden', '/privacy', '/zakelijk',
  '/over-ons', '/colofon', '/herroepingsrecht', '/checkout', '/bestaat-niet'];
const paden = process.argv.slice(2).length ? process.argv.slice(2) : VAST;

// Draait in de pagina: elk zichtbaar stukje tekst met zijn kleur en achtergrond.
function meet() {
  const doek = document.createElement('canvas'); doek.width = doek.height = 1;
  const pen = doek.getContext('2d', { willReadFrequently: true });
  const rgba = kleur => { pen.clearRect(0, 0, 1, 1); pen.fillStyle = '#000'; pen.fillStyle = kleur; pen.fillRect(0, 0, 1, 1); const d = pen.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const licht = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const uit = [];
  const loper = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const gezien = new Set();
  while (loper.nextNode()) {
    const tekst = loper.currentNode.textContent.trim();
    if (tekst.length < 2) continue;
    const el = loper.currentNode.parentElement;
    if (!el || gezien.has(el) || el.closest('script,style,noscript,svg,nextjs-portal,[data-nextjs-toast]')) continue;
    gezien.add(el);
    const vak = el.getBoundingClientRect();
    if (vak.width < 3 || vak.height < 3) continue;
    const stijl = getComputedStyle(el);
    if (stijl.visibility === 'hidden' || stijl.display === 'none') continue;
    // doorzichtigheid en achtergrond: omhoog lopen
    let dek = 1, achter = null, foto = false, verborgen = false;
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.display === 'none' || s.visibility === 'hidden') { verborgen = true; break; }
      dek *= parseFloat(s.opacity);
      if (!achter && !foto) {
        if (s.backgroundImage && s.backgroundImage !== 'none') foto = true;
        else { const k = rgba(s.backgroundColor); if (k[3] > 0.5) achter = k; }
        if (!achter && !foto && p !== el && p.querySelector(':scope > img, :scope > picture, :scope > video')) {
          const beeld = p.querySelector(':scope > img, :scope > picture, :scope > video');
          const bs = getComputedStyle(beeld);
          if (bs.position === 'absolute' || bs.position === 'fixed') foto = true;
        }
      }
    }
    if (verborgen || dek < 0.05) continue;
    if (el.closest('[disabled],[aria-disabled="true"]')) continue;
    const kleur = rgba(stijl.color);
    const [r, g, b] = kleur;
    const hoog = Math.max(r, g, b), laag = Math.min(r, g, b);
    const grijs = hoog - laag < 34 && hoog > 72 && laag < 232;
    const basis = achter || [255, 255, 255, 1];
    const a = licht(kleur), z = licht(basis);
    const contrast = (Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05);
    const waarom = [];
    if (grijs) waarom.push('grijs');
    if (dek * kleur[3] < 0.9) waarom.push('doorzichtig ' + (dek * kleur[3]).toFixed(2));
    if (!foto && contrast < 3.2) waarom.push('contrast ' + contrast.toFixed(1));
    if (!waarom.length) continue;
    uit.push({ waarom: waarom.join(', '), kleur: `rgb(${r},${g},${b})`, op: foto ? 'foto' : `rgb(${basis.slice(0, 3).join(',')})`, tekst: tekst.slice(0, 46), el: el.tagName.toLowerCase() + '.' + String(el.className?.baseVal ?? el.className).slice(0, 70) });
  }
  return uit;
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
let totaal = 0;
for (const mobiel of [false, true]) {
  const [b, h] = mobiel ? [390, 844] : [1440, 900];
  const context = await browser.newContext({ viewport: { width: b, height: h }, isMobile: mobiel, hasTouch: mobiel });
  if (!process.env.MET_POPUPS) await context.addInitScript(() => { try { localStorage.setItem('wasplek-email-popup-seen', 'true'); document.cookie = 'wasplek-cookie-consent=' + encodeURIComponent(JSON.stringify({ necessary: true, statistics: false, marketing: false, timestamp: Date.now() })) + ';path=/'; } catch {} });
  const page = await context.newPage();
  for (const pad of paden) {
    await page.goto(BASIS + pad, { waitUntil: 'networkidle', timeout: 180000 }).catch(() => null);
    const hoogte = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < hoogte; y += h) { await page.evaluate(top => window.scrollTo(0, top), y); await page.waitForTimeout(120); }
    if (process.env.MET_POPUPS) await page.waitForTimeout(Number(process.env.MET_POPUPS) || 4000);
    // alle uitklappers open, zodat ook die tekst meetelt
    await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    await page.waitForTimeout(900);
    const vondsten = await page.evaluate(meet);
    const uniek = new Map();
    for (const v of vondsten) { const sleutel = v.waarom.replace(/[0-9.]+/g, '') + v.kleur + v.op + v.el; if (!uniek.has(sleutel)) uniek.set(sleutel, { ...v, keer: 1 }); else uniek.get(sleutel).keer++; }
    totaal += uniek.size;
    console.log(`\n${mobiel ? 'TELEFOON' : 'DESKTOP '} ${pad}  →  ${uniek.size ? uniek.size + ' soorten' : 'in orde'}`);
    for (const v of uniek.values()) console.log(`   [${v.waarom}] ${v.kleur} op ${v.op} ×${v.keer}  "${v.tekst}"  <${v.el}>`);
  }
  await context.close();
}
await browser.close();
console.log('\ntotaal soorten:', totaal);
