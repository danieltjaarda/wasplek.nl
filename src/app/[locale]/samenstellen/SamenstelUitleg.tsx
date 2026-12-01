import Link from 'next/link';
import { ALLE_MODULES, MAX_HOOGTE, uitvoeringVan } from '@/lib/samensteller';
import { KAST_VAST, prijs } from '@/lib/kast';

// ============================================================
// Uitleg onder de samensteller
// ------------------------------------------------------------
// Hoe het samenstellen werkt, welke losse kasten er zijn (met maten en
// prijs) en wat je moet weten. De samensteller zelf is een hulpmiddel met
// weinig tekst; dit blok geeft de bezoeker houvast en zoekmachines inhoud.
// De lijst met kasten komt uit dezelfde gegevens als de samensteller.
// ============================================================

/** Eerste letter klein, voor midden in een regel ("Eén machine" wordt "één machine"). */
const kleineLetter = (tekst: string) => (tekst.startsWith('Eén') ? `één${tekst.slice(3)}` : tekst.charAt(0).toLowerCase() + tekst.slice(1));

export default function SamenstelUitleg() {
  const kasten = ALLE_MODULES.map(module => ({
    module,
    vanaf: Math.min(...Object.values(module.uitvoeringen).map(uitvoering => uitvoering.prijs)),
    foto: uitvoeringVan(module, 'wit', 'zwart')?.foto,
  }));
  const onder = kasten.filter(({ module }) => module.soort === 'onder');
  const boven = kasten.filter(({ module }) => module.soort === 'boven');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-4" style={{ backgroundColor: '#f6f7f5' }}>
      <section className="bg-white rounded-3xl p-6 md:p-10">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
          Zo stel je je <span className="playfair-italic">wasmachinekast</span> samen
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {[
            ['Begin met een onderkast', 'Kies de kast waar je wasmachine of droger in komt, of een opbergkast. Dat is de eerste kolom van je opstelling.'],
            ['Bouw naar links, rechts en boven', 'Met de plusjes zet je er kasten naast en bovenkasten op. Je ziet de opstelling op schaal, met de totale breedte en hoogte erbij.'],
            ['Kies kleur en greep', 'Wit of antraciet, met zwarte of zilveren handgrepen. De keuze geldt voor de hele opstelling, en de prijs telt direct mee.'],
          ].map(([kop, tekst], index) => (
            <li key={kop}>
              <span className="inline-flex w-8 h-8 rounded-full items-center justify-center text-sm font-bold text-white mb-3" style={{ backgroundColor: '#292f3e' }}>{index + 1}</span>
              <h3 className="font-bold text-gray-900 mb-1.5">{kop}</h3>
              <p className="text-gray-900 leading-relaxed">{tekst}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-white rounded-3xl p-6 md:p-10">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">De losse kasten</h2>
        <p className="text-gray-900 leading-relaxed mt-3 max-w-3xl">
          Een opstelling bestaat uit {onder.length} soorten onderkasten en {boven.length} soorten bovenkasten. Alle kasten zijn 67,5 cm diep. De prijzen hieronder zijn per kast.
        </p>
        {([['Onderkasten', onder], ['Bovenkasten', boven]] as const).map(([kop, lijst]) => (
          <div key={kop} className="mt-6">
            <h3 className="font-bold text-gray-900 mb-2">{kop}</h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 divide-y sm:divide-y-0 divide-gray-100">
              {lijst.map(({ module, vanaf }) => (
                <li key={module.code} className="flex items-baseline justify-between gap-4 py-2.5 sm:border-b sm:border-gray-100">
                  <span>
                    <span className="font-semibold text-gray-900">{module.naam}</span>
                    <span className="text-gray-900"> · {kleineLetter(module.uitleg)}</span>
                  </span>
                  <span className="text-sm text-gray-900 whitespace-nowrap">{module.breedte} × {module.hoogte} cm · vanaf {prijs(vanaf)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="bg-white rounded-3xl p-6 md:p-10">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">Goed om te weten</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6 mt-6">
          <div>
            <h3 className="font-bold text-gray-900 mb-1.5">Wat past op wat</h3>
            <p className="text-gray-900 leading-relaxed">Een bovenkast moet even breed zijn als de kast eronder, en een kolom wordt hooguit {MAX_HOOGTE} cm hoog. Op de lage onderkasten komt geen bovenkast: daar hoort een aanrechtblad op, en dat wordt niet meegeleverd. De samensteller laat alleen zien wat past.</p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 mb-1.5">Bestellen en levering</h3>
            <p className="text-gray-900 leading-relaxed">Elke kast uit je opstelling komt als eigen regel in de winkelwagen, zodat je precies ziet wat je bestelt. De levertijd is {KAST_VAST.levertijd} en op elke kast zit 10 jaar garantie.</p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 mb-1.5">Eerst opmeten</h3>
            <p className="text-gray-900 leading-relaxed">Meet de breedte en hoogte van de plek waar de kast komt, en let op leidingen, plinten en een schuin dak. De maten van je opstelling staan tijdens het samenstellen in beeld.</p>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 mb-1.5">Liever kant-en-klaar?</h3>
            <p className="text-gray-900 leading-relaxed">
              Bekijk dan de vaste opstellingen bij de <Link href="/wasmachinekasten" className="font-semibold text-gray-900 underline">wasmachinekasten</Link>:{' '}
              <Link href="/wasmachinekasten/dubbel" className="font-semibold text-gray-900 underline">Dubbel</Link>,{' '}
              <Link href="/wasmachinekasten/stapel" className="font-semibold text-gray-900 underline">Stapel</Link> en{' '}
              <Link href="/wasmachinekasten/enkel" className="font-semibold text-gray-900 underline">Enkel</Link>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
