import type { ReactNode } from 'react';

// ============================================================
// Bouwstenen voor de tekst van een adviesartikel of landingspagina
// ------------------------------------------------------------
// Een artikel (src/content/advies/*.tsx) is opgebouwd uit deze onderdelen:
// koppen, alinea's, lijsten, een tabel en een kader. Zo ziet elk artikel er
// hetzelfde uit en staat de opmaak op één plek. Links in de tekst krijgen
// hun stijl van het omhullende vak (zie `Artikeltekst`).
// ============================================================

/** Het vak om de lopende tekst: regelt de stijl van links erin. */
export function Artikeltekst({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`[&_a]:font-semibold [&_a]:text-gray-900 [&_a]:underline [&_a]:underline-offset-2 ${className}`}>
      {children}
    </div>
  );
}

/** Tussenkop van een hoofdstuk (h2). */
export function Kop({ children }: { children: ReactNode }) {
  return <h2 className="text-2xl font-bold text-gray-900 leading-snug mt-10 first:mt-0 mb-3">{children}</h2>;
}

/** Kleinere kop binnen een hoofdstuk (h3). */
export function Tussenkop({ children }: { children: ReactNode }) {
  return <h3 className="text-lg font-bold text-gray-900 mt-6 mb-1.5">{children}</h3>;
}

export function P({ children }: { children: ReactNode }) {
  return <p className="text-gray-900 leading-relaxed mb-4">{children}</p>;
}

/** Opsomming met bolletjes. */
export function Lijst({ punten }: { punten: ReactNode[] }) {
  return (
    <ul className="list-disc pl-5 space-y-1.5 text-gray-900 leading-relaxed mb-4 marker:text-gray-900">
      {punten.map((punt, index) => <li key={index}>{punt}</li>)}
    </ul>
  );
}

/** Genummerde stappen. */
export function Stappen({ stappen }: { stappen: ReactNode[] }) {
  return (
    <ol className="list-decimal pl-5 space-y-2 text-gray-900 leading-relaxed mb-4 marker:font-semibold marker:text-gray-900">
      {stappen.map((stap, index) => <li key={index}>{stap}</li>)}
    </ol>
  );
}

/**
 * Tabel. Op een telefoon is een tabel met drie kolommen te breed; daar staat elke rij
 * als blok onder elkaar, met de kolomnaam klein boven elke waarde (uit `data-label`).
 */
export function Tabel({ koppen, rijen }: { koppen: string[]; rijen: ReactNode[][] }) {
  return (
    <div className="mb-5 rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm text-left max-sm:block">
        <thead className="max-sm:hidden">
          <tr style={{ backgroundColor: '#eef2ef' }}>
            {koppen.map((kop, index) => <th key={index} scope="col" className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">{kop}</th>)}
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {rijen.map((rij, index) => (
            <tr key={index} className="border-t border-gray-200 align-top max-sm:block max-sm:px-4 max-sm:py-3 max-sm:first:border-t-0">
              {rij.map((cel, kolom) => (
                <td
                  key={kolom}
                  data-label={koppen[kolom] || undefined}
                  className={`px-4 py-3 text-gray-900 max-sm:block max-sm:px-0 max-sm:py-0 max-sm:whitespace-normal ${kolom === 0 ? 'font-semibold text-gray-900 max-sm:text-base' : 'max-sm:mt-2 max-sm:before:block max-sm:before:text-xs max-sm:before:font-semibold max-sm:before:text-gray-900 max-sm:before:content-[attr(data-label)]'} ${typeof cel === 'string' && cel.length <= 22 ? 'sm:whitespace-nowrap' : ''}`}
                >
                  {cel}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * De kern in een paar punten, naast de tekst op een breed scherm en erboven op een smal scherm.
 * Geen kop (h2/h3): het is een samenvatting, geen eigen hoofdstuk.
 */
export function Samenvatting({ punten, children, className = '' }: { punten: ReactNode[]; children?: ReactNode; className?: string }) {
  return (
    <aside className={`rounded-2xl p-5 md:p-6 lg:sticky lg:top-28 lg:self-start ${className}`} style={{ backgroundColor: '#e3ebe7' }}>
      <p className="font-bold text-gray-900 mb-2">In het kort</p>
      <ul className="space-y-2 text-sm text-gray-900 leading-relaxed">
        {punten.map((punt, index) => (
          <li key={index} className="flex gap-2">
            <span aria-hidden="true" className="mt-[0.55em] w-1.5 h-1.5 rounded-full bg-gray-900 flex-shrink-0" />
            <span>{punt}</span>
          </li>
        ))}
      </ul>
      {children && <div className="mt-4">{children}</div>}
    </aside>
  );
}

/** Uitgelicht vak: de korte conclusie of een waarschuwing. */
export function Kader({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl p-5 md:p-6 my-6" style={{ backgroundColor: '#e3ebe7' }}>
      <p className="font-bold text-gray-900 mb-1.5">{titel}</p>
      <div className="text-gray-900 leading-relaxed [&>p:last-child]:mb-0 [&>ul:last-child]:mb-0">{children}</div>
    </div>
  );
}

/** Waar een feit vandaan komt (bijvoorbeeld de site van een andere winkel) en wanneer het is bekeken. */
export function Bron({ children }: { children: ReactNode }) {
  return <p className="text-xs text-gray-900 leading-relaxed mb-4">{children}</p>;
}
