/* eslint-disable @next/next/no-img-element */

// ============================================================
// Keurmerken: logo's die vanzelf voorbij schuiven (balk onder de hero)
// ------------------------------------------------------------
// Een doorlopende baan met de logo's van de keurmerken. De lijst staat er
// twee keer achter elkaar in; de baan schuift precies één lijst op en begint
// dan ongemerkt opnieuw (zie .keurmerk-baan in globals.css). Geen script:
// het schuiven en het stilstaan onder de muis gaan met gewone stijlregels.
//
// De keurmerken horen bij de bureaus die aan de winkel worden toegevoegd.
// Zet hier alleen een keurmerk bij waarvan het certificaat er is.
//
// Logo toevoegen of vervangen: zet het bestand in /public/keurmerken en
// vul `logo` in. Zonder `logo` staat de naam er in letters.
// ============================================================

interface Keurmerk {
  naam: string;
  /** Bestand in /public/keurmerken, met de maat in beeldpunten (voor de juiste verhouding). */
  logo?: { src: string; breedte: number; hoogte: number };
}

// De bestanden zijn 120 punten hoog, met een doorzichtige achtergrond.
// Bronnen (1 december 2026): TÜV Rheinland en GS van Wikimedia Commons,
// GREENGUARD van ul.com, CE uit de eigen bestanden. Het logo van BIFMA
// ontbreekt nog en staat er daarom in letters.
const KEURMERKEN: Keurmerk[] = [
  { naam: 'TÜV Rheinland', logo: { src: '/keurmerken/tuv-rheinland.png', breedte: 469, hoogte: 120 } },
  { naam: 'GS', logo: { src: '/keurmerken/gs.png', breedte: 151, hoogte: 120 } },
  { naam: 'CE', logo: { src: '/keurmerken/ce.png', breedte: 120, hoogte: 120 } },
  { naam: 'BIFMA' },
  { naam: 'GREENGUARD', logo: { src: '/keurmerken/greenguard.png', breedte: 100, hoogte: 120 } },
];

function Rij({ groot, verborgen = false }: { groot: boolean; verborgen?: boolean }) {
  const hoogte = groot ? 28 : 20;
  return (
    <ul className={`flex items-center flex-shrink-0 ${groot ? 'gap-7 pr-7' : 'gap-5 pr-5'}`} aria-hidden={verborgen || undefined}>
      {KEURMERKEN.map(({ naam, logo }) => (
        <li key={naam} className="flex-shrink-0 flex items-center">
          {logo ? (
            <img
              src={logo.src}
              alt={verborgen ? '' : `Keurmerk ${naam}`}
              width={Math.round((logo.breedte / logo.hoogte) * hoogte)}
              height={hoogte}
              decoding="async"
              className="w-auto"
              style={{ height: hoogte }}
            />
          ) : (
            <span className={`font-bold text-gray-900 whitespace-nowrap border-2 border-gray-900 rounded-md leading-none ${groot ? 'text-xs px-2 py-1.5' : 'text-[9px] px-1.5 py-1'}`}>
              {naam}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function KeurmerkSlider({ groot = false }: { groot?: boolean }) {
  return (
    <div
      className={`keurmerk-venster overflow-hidden ${groot ? 'w-60 lg:w-72' : 'w-full'}`}
      role="group"
      aria-label="Keurmerken"
    >
      <div className="keurmerk-baan flex w-max">
        <Rij groot={groot} />
        <Rij groot={groot} verborgen />
      </div>
    </div>
  );
}
