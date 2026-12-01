'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { ALLE_MODULES, uitvoeringVan } from '@/lib/samensteller';

// ============================================================
// Doorlopende demo van de samensteller (rechterblok van de hero)
// ------------------------------------------------------------
// Een muis klikt op een plusje en er verschijnt een kast; daarna een
// bovenkast, een ladekast en een hoge kast. Het is een vast verloop met de
// echte onderdelen; de bezoeker bedient het niet. Wie minder beweging wil, ziet de eindstand zonder animatie.
// ============================================================

// De opstelling in centimeters: x vanaf links, y vanaf de vloer.
const BREEDTE = 168;
const HOOGTE = 238;

const ONDERDELEN = [
  { code: 'WDS', x: 50, y: 0, stap: 1 },
  { code: 'WDA68H', x: 50, y: 162, stap: 2 },
  { code: 'WDUS', x: 118, y: 0, stap: 3 },
  { code: 'WDG50', x: 0, y: 0, stap: 4 },
];

// De plusvakken: zichtbaar vanaf stap `vanaf` tot er in stap `tot` op geklikt is.
const VAKKEN = [
  { x: 50, y: 0, b: 68, h: 162, vanaf: 0, tot: 1 },
  { x: 50, y: 162, b: 68, h: 76, vanaf: 1, tot: 2 },
  { x: 118, y: 0, b: 50, h: 162, vanaf: 1, tot: 3 },
  { x: 0, y: 0, b: 50, h: 162, vanaf: 1, tot: 4 },
];

type Doel = 'start' | 0 | 1 | 2 | 3 | 'knop';

// Het verloop: wachten (ms), dan de muis ergens heen of klikken.
const VERLOOP: Array<{ wacht: number; ga?: Doel; klik?: number; verberg?: boolean; opnieuw?: boolean }> = [
  { wacht: 800, ga: 0 },
  { wacht: 950, klik: 1 },
  { wacht: 900, ga: 1 },
  { wacht: 950, klik: 2 },
  { wacht: 900, ga: 2 },
  { wacht: 950, klik: 3 },
  { wacht: 900, ga: 3 },
  { wacht: 950, klik: 4 },
  { wacht: 1000, ga: 'knop' },
  { wacht: 2800, verberg: true },
  { wacht: 600, opnieuw: true },
];

/** `boven`: aantal pixels dat bovenin vrij blijft, bijvoorbeeld voor een kop die over de demo heen staat. */
export default function SamenstelDemo({ boven = 18 }: { boven?: number }) {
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
      setStap(4);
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
  const ONDER = smal ? 84 : 104;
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
    const v = VAKKEN[doel];
    const plek = vak(v.x, v.y, v.b, v.h);
    // De punt van de pijl zit linksboven in het plaatje, net naast het midden van het plusje.
    return { x: plek.left + plek.width / 2 - 2, y: plek.top + plek.height / 2 - 1 };
  })();

  return (
    <div
      ref={vlakRef}
      className="absolute inset-0 overflow-hidden select-none"
      style={{ background: 'linear-gradient(180deg, #2c313b 0%, #1f232b 100%)' }}
      aria-hidden="true"
    >
      {/* Vloer */}
      <div className="absolute inset-x-0 bottom-0" style={{ top: vloer - 4, background: 'linear-gradient(180deg, #171a20 0%, #121419 100%)', borderTop: '1px solid rgba(255,255,255,0.07)' }} />

      {schaal > 0 && (
        <div style={{ opacity: zichtbaar ? 1 : 0, transition: 'opacity 500ms ease' }}>
          {/* Plusvakken */}
          {VAKKEN.map((v, index) =>
            stap >= v.vanaf && stap < v.tot ? (
              <div
                key={`vak-${index}`}
                className={`absolute flex items-center justify-center rounded-md ${rustig ? '' : 'demo-vak'}`}
                style={{ ...vak(v.x, v.y, v.b, v.h), border: '1.5px dashed rgba(255,255,255,0.4)' }}
              >
                <span className="w-6 h-6 rounded-full bg-white text-gray-900 flex items-center justify-center shadow">
                  <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                </span>
              </div>
            ) : null
          )}

          {/* Kasten */}
          {ONDERDELEN.map(deel => {
            const module = ALLE_MODULES.find(m => m.code === deel.code);
            const uitvoering = module ? uitvoeringVan(module, 'wit', 'zwart') : undefined;
            if (!module || !uitvoering || stap < deel.stap) return null;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={deel.code}
                src={uitvoering.foto}
                alt=""
                draggable={false}
                className={`absolute object-fill ${rustig ? '' : 'demo-kast'}`}
                style={vak(deel.x, deel.y, module.breedte, module.hoogte)}
              />
            );
          })}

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
                transition: `transform ${klik ? 120 : 800}ms cubic-bezier(0.22, 1, 0.36, 1)`,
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
