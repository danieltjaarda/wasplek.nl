'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Plus } from 'lucide-react';
import { ALLE_MODULES, uitvoeringVan } from '@/lib/samensteller';

// ============================================================
// Doorlopende demo van de samensteller (rechterblok van de hero)
// ------------------------------------------------------------
// Een muis klikt op een plusje en er verschijnt een kast, tot er een hele
// wand staat: twee wasmachinekasten in het midden, een hoge kast aan beide
// kanten en bovenkasten over de hele breedte. Het is een vast verloop met de
// echte onderdelen; de bezoeker bedient het niet. Wie minder beweging wil, ziet de eindstand zonder animatie.
// ============================================================

// De opstelling in centimeters: x vanaf links, y vanaf de vloer. Ze is symmetrisch en wordt
// in deze volgorde gebouwd: eerst de onderste rij vanuit het midden, dan de bovenkasten van
// links naar rechts. Het plusvak van een onderdeel is te zien vanaf stap `vanaf` (zodra de
// kast ernaast of eronder staat) tot erop geklikt is.
const BREEDTE = 236;
const HOOGTE = 238;

const ONDERDELEN = [
  { code: 'WDS', x: 50, y: 0, vanaf: 0 },
  { code: 'WDS', x: 118, y: 0, vanaf: 1 },
  { code: 'WDG50', x: 186, y: 0, vanaf: 2 },
  { code: 'WDG50', x: 0, y: 0, vanaf: 1 },
  { code: 'WDA50H', x: 0, y: 162, vanaf: 4 },
  { code: 'WDA68H', x: 50, y: 162, vanaf: 1 },
  { code: 'WDA68H', x: 118, y: 162, vanaf: 2 },
  { code: 'WDA50H', x: 186, y: 162, vanaf: 3 },
].flatMap((deel, index) => {
  const kast = ALLE_MODULES.find(m => m.code === deel.code);
  const foto = kast && uitvoeringVan(kast, 'wit', 'zwart')?.foto;
  // Onderdeel nummer 1 staat er na de eerste klik, nummer 2 na de tweede, enzovoort.
  return kast && foto ? [{ ...deel, b: kast.breedte, h: kast.hoogte, foto, stap: index + 1 }] : [];
});

// De kamer achter de demo (de hero op de telefoon): een foto van een lege wand met een eiken vloer.
// De foto staat onderin het blok en is minstens `minBreedte` breed, zodat er onderin genoeg vloer is
// voor de knop; in een breder blok groeit hij mee. De maten zijn die van de foto in pixels; op
// `vloerlijn` gaat de wand over in de vloer. De kleuren vullen het blok zolang de foto nog laadt.
const KAMER = {
  foto: '/kasten/hero-kamer-mobiel.jpg',
  breedte: 840,
  hoogte: 1536,
  vloerlijn: 1311,
  minBreedte: 431,
  kleuren: 'linear-gradient(180deg, #3a392d 0%, #555344 calc(100% - 115px), #ab957a calc(100% - 115px))',
};

// Waar de muis heen gaat: het beginpunt, het plusvak van een onderdeel (nummer in de lijst) of de knop.
type Doel = 'start' | number | 'knop';

// Het verloop: wachten (ms), dan de muis ergens heen of klikken. Per onderdeel gaat de muis
// naar het plusvak en klikt; aan het eind gaat hij naar de knop en begint alles opnieuw.
const VERLOOP: Array<{ wacht: number; ga?: Doel; klik?: number; verberg?: boolean; opnieuw?: boolean }> = [
  ...ONDERDELEN.flatMap((deel, index) => [
    { wacht: index === 0 ? 800 : 500, ga: index },
    { wacht: 700, klik: deel.stap },
  ]),
  { wacht: 1000, ga: 'knop' },
  { wacht: 2800, verberg: true },
  { wacht: 600, opnieuw: true },
];

/**
 * `boven`: aantal pixels dat bovenin vrij blijft, bijvoorbeeld voor een kop die over de demo heen staat.
 * `kamer`: de kasten komen in een kamer te staan (foto van wand en vloer) in plaats van op het donkere vlak.
 */
export default function SamenstelDemo({ boven = 18, kamer = false }: { boven?: number; kamer?: boolean }) {
  const vlakRef = useRef<HTMLDivElement>(null);
  const [maat, setMaat] = useState({ b: 0, h: 0 });
  const [stap, setStap] = useState(0);
  const [doel, setDoel] = useState<Doel>('start');
  const [klik, setKlik] = useState(false);
  const [zichtbaar, setZichtbaar] = useState(true);
  const [rustig, setRustig] = useState(false);

  // De demo tekent op schaal in het vlak dat er is.
  useEffect(() => {
    const vlak = vlakRef.current;
    if (!vlak) return;
    const meet = () => setMaat({ b: vlak.clientWidth, h: vlak.clientHeight });
    meet();
    const kijker = new ResizeObserver(meet);
    kijker.observe(vlak);
    return () => kijker.disconnect();
  }, []);

  // Het verloop afspelen, steeds opnieuw. Alleen zolang het blok in beeld is.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRustig(true);
      setStap(ONDERDELEN.length);
      return;
    }
    let index = 0;
    let wekker: ReturnType<typeof setTimeout>;
    let klikWekker: ReturnType<typeof setTimeout>;
    let inBeeld = true;

    const volgende = () => {
      const nu = VERLOOP[index];
      wekker = setTimeout(() => {
        if (!inBeeld) return; // gaat verder zodra het blok weer in beeld komt
        if (nu.ga !== undefined) setDoel(nu.ga);
        if (nu.klik !== undefined) {
          setKlik(true);
          klikWekker = setTimeout(() => {
            setKlik(false);
            setStap(nu.klik as number);
          }, 170);
        }
        if (nu.verberg) setZichtbaar(false);
        if (nu.opnieuw) {
          setStap(0);
          setDoel('start');
          setZichtbaar(true);
        }
        index = (index + 1) % VERLOOP.length;
        volgende();
      }, nu.wacht);
    };
    volgende();

    const kijker = new IntersectionObserver(([item]) => {
      const was = inBeeld;
      inBeeld = item.isIntersecting;
      if (inBeeld && !was) {
        clearTimeout(wekker);
        volgende();
      }
    });
    if (vlakRef.current) kijker.observe(vlakRef.current);

    return () => {
      clearTimeout(wekker);
      clearTimeout(klikWekker);
      kijker.disconnect();
    };
  }, []);

  // Van centimeters naar pixels. Onderin blijft ruimte voor de knop.
  // In een smal blok (tablet) is de knop onderin lager.
  const smal = maat.b < 300;
  // In de kamer staan de kasten op de vloer van de foto, een klein stukje vóór de wand.
  const vloerband = ((KAMER.hoogte - KAMER.vloerlijn) / KAMER.breedte) * Math.max(KAMER.minBreedte, maat.b);
  const ONDER = kamer ? Math.round(vloerband * 0.9) : smal ? 84 : 104;
  const BOVEN = boven;
  const schaal = maat.b > 0 ? Math.max(0.3, Math.min((maat.h - ONDER - BOVEN) / HOOGTE, (maat.b - 44) / BREEDTE)) : 0;
  const links = (maat.b - BREEDTE * schaal) / 2;
  const vloer = maat.h - ONDER;
  const px = (cm: number) => Math.round(cm * schaal);
  const vak = (x: number, y: number, b: number, h: number) => ({
    left: Math.round(links + x * schaal),
    top: Math.round(vloer - (y + h) * schaal),
    width: px(b) + 1,
    height: px(h) + 1,
  });

  const muis = (() => {
    if (doel === 'start') return { x: maat.b - 36, y: maat.h - 150 };
    if (doel === 'knop') return { x: maat.b * 0.62, y: maat.h - 58 };
    const v = ONDERDELEN[doel];
    const plek = vak(v.x, v.y, v.b, v.h);
    // De punt van de pijl zit linksboven in het plaatje, net naast het midden van het plusje.
    return { x: plek.left + plek.width / 2 - 2, y: plek.top + plek.height / 2 - 1 };
  })();

  return (
    <div
      ref={vlakRef}
      className="absolute inset-0 overflow-hidden select-none"
      style={{ background: kamer ? KAMER.kleuren : 'linear-gradient(180deg, #2c313b 0%, #1f232b 100%)' }}
      aria-hidden="true"
    >
      {kamer ? (
        // Alleen de telefoon toont de kamer; een breder scherm haalt de kleinste versie op.
        <Image
          src={KAMER.foto}
          alt=""
          width={KAMER.breedte}
          height={KAMER.hoogte}
          sizes={`(max-width: 455px) ${KAMER.minBreedte}px, (max-width: 767px) 100vw, 1px`}
          preload
          draggable={false}
          className="absolute bottom-0 left-1/2 max-w-none -translate-x-1/2"
          style={{ width: `max(${KAMER.minBreedte}px, 100%)`, height: 'auto' }}
        />
      ) : (
        /* Vloer */
        <div className="absolute inset-x-0 bottom-0" style={{ top: vloer - 4, background: 'linear-gradient(180deg, #171a20 0%, #121419 100%)', borderTop: '1px solid rgba(255,255,255,0.07)' }} />
      )}

      {schaal > 0 && (
        <div style={{ opacity: zichtbaar ? 1 : 0, transition: 'opacity 500ms ease' }}>
          {/* Plusvakken */}
          {ONDERDELEN.map(v =>
            stap >= v.vanaf && stap < v.stap ? (
              <div
                key={`vak-${v.stap}`}
                className={`absolute flex items-center justify-center rounded-md ${rustig ? '' : 'demo-vak'}`}
                style={{ ...vak(v.x, v.y, v.b, v.h), border: '1.5px dashed rgba(255,255,255,0.4)' }}
              >
                <span className="w-6 h-6 rounded-full bg-white text-gray-900 flex items-center justify-center shadow">
                  <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                </span>
              </div>
            ) : null
          )}

          {/* Kasten. In de kamer krijgen ze het warme licht van de foto en werpen ze samen één schaduw
              op de wand en de vloer; het licht komt van rechts. */}
          <div className="absolute inset-0" style={kamer ? { filter: 'sepia(0.16) brightness(0.93) drop-shadow(-12px 3px 12px rgba(0,0,0,0.5)) drop-shadow(0 2px 3px rgba(0,0,0,0.35))' } : undefined}>
            {ONDERDELEN.map(deel =>
              stap >= deel.stap ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={deel.stap}
                  src={deel.foto}
                  alt=""
                  draggable={false}
                  className={`absolute object-fill ${rustig ? '' : 'demo-kast'}`}
                  // Een dun lijntje om elke kast, zodat de losse onderdelen in het witte vlak te zien blijven.
                  style={{ ...vak(deel.x, deel.y, deel.b, deel.h), outline: '1px solid rgba(60,55,45,0.13)', outlineOffset: -1 }}
                />
              ) : null
            )}
          </div>

          {/* Klik: een kring op de plek van de muis */}
          {klik && <span className="absolute demo-kring rounded-full border-2 border-white" style={{ left: muis.x - 14, top: muis.y - 15, width: 36, height: 36 }} />}

          {/* Muis */}
          {!rustig && (
            <svg
              className="absolute z-10 drop-shadow-lg"
              width="26"
              height="26"
              viewBox="0 0 24 24"
              style={{
                left: 0,
                top: 0,
                transform: `translate(${muis.x}px, ${muis.y}px) scale(${klik ? 0.82 : 1})`,
                transformOrigin: '4px 3px',
                transition: `transform ${klik ? 120 : 650}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            >
              <path d="M4 3l14.5 6.2-5.9 2.1-2.1 5.9L4 3z" fill="#ffffff" stroke="#111827" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      )}

      <style jsx>{`
        @keyframes demoKast {
          from { opacity: 0; transform: translateY(10px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes demoVak {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes demoKring {
          from { opacity: 0.9; transform: scale(0.4); }
          to { opacity: 0; transform: scale(1.5); }
        }
        .demo-kast { animation: demoKast 420ms cubic-bezier(0.22, 1, 0.36, 1) backwards; transform-origin: 50% 100%; }
        .demo-vak { animation: demoVak 350ms ease backwards; }
        .demo-kring { animation: demoKring 450ms ease-out forwards; }
      `}</style>
    </div>
  );
}
