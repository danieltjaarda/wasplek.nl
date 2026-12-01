/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { Check, Plus } from 'lucide-react';
import { ALLE_MODULES, uitvoeringVan } from '@/lib/samensteller';

// ============================================================
// Kaart tussen de producten: "Stel je eigen combinatie samen"
// ------------------------------------------------------------
// Staat in het raster van de overzichtspagina en linkt naar de samensteller.
// De tekening is een vaste opstelling van echte onderdelen met plusvakken
// ernaast, in dezelfde kleuren als "Ontdek onze series" op de homepage.
//
// Op desktop is de kaart even hoog als de productkaarten ernaast; daarom is
// de tekening daar kleiner dan op de telefoon, waar de kaart de volle breedte
// heeft. De schaal staat in de CSS-variabele `--cm` (pixels per centimeter)
// en alle maten in de tekening worden daaruit berekend.
// (Eerder geprobeerd met de eenheid `cqh`: die gaf 0 zodra het tekenvak zijn
// hoogte van een minimumhoogte kreeg, dus dat is het niet geworden.)
// ============================================================

const VLAK = '#d3dfdb';
const WOLK = '#e6eeeb';
const LIJN = '#6f8782';

/** De hoogte (in cm) van de tekening: die van de hoogste kast. */
const HOOGTE_CM = 200;
const OPSTELLING = ['WDO50', 'WDLT', 'WDUS'];
/**
 * Twee formaten, elk met eigen maten per schermbreedte (telefoon en tablet, smalle desktop, brede desktop):
 *  - 'vak'  : op de overzichtspagina, even groot als de lage productkaarten daar;
 *  - 'hoog' : bij Top producten op de homepage, waar de kaarten smaller en hoger zijn;
 *  - 'menu' : klein, in het uitklapmenu van de header (zonder de lijst met vinkjes).
 */
const FORMATEN = {
  vak: {
    kaart: 'rounded-2xl p-5 xl:p-6',
    lijst: 'text-sm',
    kop: 'text-2xl lg:text-xl xl:text-2xl',
    schaal: '[--cm:0.88px] lg:[--cm:0.52px] xl:[--cm:0.7px]',
    knop: 'px-6 py-3 lg:py-2.5 xl:py-3',
  },
  hoog: {
    kaart: 'rounded-3xl p-5 lg:p-4 xl:p-5',
    lijst: 'text-sm lg:text-[13px] xl:text-sm',
    kop: 'text-2xl lg:text-lg xl:text-2xl',
    schaal: '[--cm:0.88px] lg:[--cm:0.76px] xl:[--cm:0.88px]',
    knop: 'px-4 py-3 lg:text-sm xl:text-base whitespace-nowrap',
  },
  menu: {
    kaart: 'rounded-2xl p-4',
    lijst: '',
    kop: 'text-lg',
    schaal: '[--cm:0.54px]',
    knop: 'px-4 py-2.5 text-sm whitespace-nowrap',
  },
};

/** Een maat in centimeters, omgerekend met de schaal van de tekening. */
const maat = (cm: number, extra = 0) => `calc(var(--cm) * ${cm} + ${extra}px)`;

export default function SamenstelKaart({ formaat = 'vak', className = '' }: { formaat?: keyof typeof FORMATEN; className?: string }) {
  const stijl = FORMATEN[formaat];
  const kasten = OPSTELLING.map(code => ALLE_MODULES.find(module => module.code === code)).filter(
    (module): module is NonNullable<typeof module> => !!module
  );

  return (
    <Link
      href="/samenstellen"
      prefetch={true}
      className={`group relative overflow-hidden flex flex-col items-center text-center ${stijl.kaart} ${className}`}
      style={{ backgroundColor: VLAK }}
    >
      {/* Wolkvormen */}
      <div className="absolute rounded-full aspect-square w-[80%] left-[32%] -top-[12%]" style={{ backgroundColor: WOLK }} aria-hidden="true" />
      <div className="absolute rounded-full aspect-square w-[90%] -left-[34%] top-[46%]" style={{ backgroundColor: WOLK }} aria-hidden="true" />

      <h3 className={`relative font-bold text-gray-900 leading-tight text-balance ${stijl.kop}`}>
        Stel je <span className="playfair-italic">eigen</span> combinatie samen
      </h3>

      {/* Tekening: drie kasten met plusvakken links en rechts */}
      <div className={`relative flex-1 flex items-center justify-center ${formaat === 'menu' ? 'my-3' : 'my-4'} ${stijl.schaal}`} aria-hidden="true">
        <div className="flex items-end" style={{ height: maat(HOOGTE_CM) }}>
          <PlusVak />
          {kasten.map((module, index) => {
            const uitvoering = uitvoeringVan(module, 'antraciet', 'zwart');
            return uitvoering ? (
              <img
                key={module.code}
                src={uitvoering.foto}
                alt=""
                className="object-fill flex-shrink-0"
                // één pixel overlap, zodat er geen naad tussen de kasten zit
                style={{ width: maat(module.breedte, index > 0 ? 1 : 0), height: maat(module.hoogte), marginLeft: index > 0 ? -1 : 0 }}
              />
            ) : null;
          })}
          <PlusVak />
        </div>
      </div>

      {formaat === 'vak' && <p className="relative text-sm text-gray-900 mb-2 lg:hidden">Ontwerp een opstelling die past bij jouw ruimte</p>}
      {formaat !== 'menu' && (
      <ul className={`relative text-gray-900 mb-4 space-y-1 text-left ${stijl.lijst}`}>
        <li className="flex items-center gap-2"><Check className="w-4 h-4 flex-shrink-0" strokeWidth={2.5} />Combineer losse kasten</li>
        <li className="flex items-center gap-2"><Check className="w-4 h-4 flex-shrink-0" strokeWidth={2.5} />Kies kleur en greep</li>
      </ul>
      )}

      <span
        className={`relative inline-flex items-center justify-center w-full rounded-full text-white font-semibold transition-colors group-hover:bg-black! ${stijl.knop}`}
        style={{ backgroundColor: '#292f3e' }}
      >
        Zelf samenstellen
      </span>
    </Link>
  );
}

/** Een gestippeld vak met twee plusjes, zoals in de samensteller. */
function PlusVak() {
  const plus = (
    <span className="size-[18px] rounded-full bg-white text-gray-900 flex items-center justify-center shadow-sm">
      <Plus className="w-3 h-3" strokeWidth={3} />
    </span>
  );
  return (
    <div className="flex flex-col flex-shrink-0 h-full rounded-md" style={{ width: `max(1.75rem, ${maat(38)})`, border: `1.5px dashed ${LIJN}` }}>
      <div className="flex items-center justify-center h-[24%]" style={{ borderBottom: `1.5px dashed ${LIJN}` }}>{plus}</div>
      <div className="flex-1 flex items-center justify-center">{plus}</div>
    </div>
  );
}
