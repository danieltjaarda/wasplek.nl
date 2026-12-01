import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import KastKaart from '@/components/KastKaart';
import SamenstelKaart from '@/components/SamenstelKaart';
import { getStorefrontProducts } from '@/lib/storefrontData';
import { OVERZICHT_ZOEK, SERIES, isKast, type SerieSlug } from '@/lib/kast';
import JsonLd from '@/components/JsonLd';
import { kruimelSchema, lijstSchema } from '@/lib/seo';
import { korteNaam } from '@/lib/kastPagina';
import KastenUitleg, { inleiding } from './KastenUitleg';

// ============================================================
// Overzicht van de wasmachinekasten
// ------------------------------------------------------------
// Eén pagina voor alle kasten en één per serie (Enkel, Dubbel, Stapel).
// Bewust rustig gehouden: een kop, de series als knoppen en de kasten in een
// raster. Tussen de kasten staat één kaart die naar de samensteller leidt.
// De producten worden op de server opgehaald, zodat de pagina vooraf
// klaargezet kan worden en er meteen staat.
// ============================================================

/** De hoeveelste plek in het raster de kaart van de samensteller krijgt. */
const PLEK_SAMENSTELLER = 2;

export default async function KastenOverzicht({ serie }: { serie?: SerieSlug }) {
  const alle = (await getStorefrontProducts()).filter(isKast);
  const gekozen = SERIES.find(item => item.slug === serie);
  const kasten = gekozen ? alle.filter(product => product.kast.serie === gekozen.serie) : alle;
  const standaard = kasten.filter(product => !product.kast.plus);
  const plus = kasten.filter(product => product.kast.plus);
  const plek = Math.min(PLEK_SAMENSTELLER, standaard.length);

  // Elke knop krijgt links een plaatje van de kast; "Alle kasten" laat de drie series naast elkaar zien.
  const tabs = [{ href: '/wasmachinekasten', naam: 'Alle kasten', actief: !gekozen, kasten: SERIES.map(item => item.uitsnede) }].concat(
    SERIES.map(item => ({ href: `/wasmachinekasten/${item.slug}`, naam: item.titel, actief: gekozen?.slug === item.slug, kasten: [item.uitsnede] }))
  );

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      {/* Voor zoekmachines: het kruimelpad en de kasten op deze pagina */}
      <JsonLd
        data={[
          kruimelSchema([
            { naam: 'Wasmachinekasten', pad: '/wasmachinekasten' },
            ...(gekozen ? [{ naam: `${gekozen.titel}-serie`, pad: `/wasmachinekasten/${gekozen.slug}` }] : []),
          ]),
          lijstSchema(
            OVERZICHT_ZOEK[gekozen?.slug ?? 'alle'].kop,
            kasten.map(product => ({ naam: `Wasmachinekast ${korteNaam(product.kast)}`, pad: `/products/${product.handle}` }))
          ),
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-16">
        {/* Kruimelpad */}
        <nav className="flex mb-5" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm">
            <li>
              <Link href="/" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Home</Link>
            </li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li>
              {gekozen ? (
                <Link href="/wasmachinekasten" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Wasmachinekasten</Link>
              ) : (
                <span className="text-gray-900 font-semibold">Wasmachinekasten</span>
              )}
            </li>
            {gekozen && (
              <>
                <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
                <li><span className="text-gray-900 font-semibold">{gekozen.titel}</span></li>
              </>
            )}
          </ol>
        </nav>

        {/* Kop */}
        {/* De hoofdkop is het zoekwoord van deze pagina (zie OVERZICHT_ZOEK); de naam van de serie staat erboven. */}
        {gekozen && <p className="text-xs font-semibold tracking-[0.14em] uppercase text-gray-900 mb-1">{gekozen.titel}-serie</p>}
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{OVERZICHT_ZOEK[gekozen?.slug ?? 'alle'].kop}</h1>
        <p className="text-gray-900 mt-2 max-w-2xl">{inleiding(gekozen?.slug)}</p>

        {/* Series */}
        <div className="flex gap-2 overflow-x-auto mt-5 mb-6 pb-1 scrollbar-hide">
          {tabs.map(tab => (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch={true}
              className={`flex-shrink-0 flex items-center gap-2.5 pl-1.5 pr-5 py-1.5 rounded-full text-sm font-semibold transition-colors ${tab.actief ? 'bg-gray-900 text-white' : 'bg-white text-gray-900 hover:bg-gray-100'}`}
            >
              {/* De kast staat op een groen vlakje: de kasten zijn wit en zouden op de witte knop wegvallen */}
              <span className="flex items-center justify-center gap-1 h-10 min-w-10 px-2.5 rounded-full" style={{ backgroundColor: '#d3dfdb' }} aria-hidden="true">
                {tab.kasten.map(kast => (
                  <Image key={kast} src={kast} alt="" width={48} height={70} className="h-[30px] w-auto" />
                ))}
              </span>
              {tab.naam}
            </Link>
          ))}
        </div>

        {/* Kasten, met de kaart van de samensteller ertussen */}
        {standaard.length > 0 && (
          <h2 className="text-lg font-bold text-gray-900 mb-3">
            {gekozen ? `${standaard.length} kasten in de ${gekozen.titel}-serie` : `${standaard.length} wasmachinekasten`}
          </h2>
        )}
        {standaard.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
            {standaard.slice(0, plek).map(product => <KastKaart key={product.id} product={product} />)}
            <SamenstelKaart className="max-lg:col-span-2" />
            {standaard.slice(plek).map(product => <KastKaart key={product.id} product={product} />)}
          </div>
        )}

        {plus.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Met extra zijkasten</h2>
            <p className="text-gray-900 mt-1 mb-5 max-w-xl">
              Dezelfde kasten, met zijkasten erbij. Het aanrechtblad voor op de zijkasten wordt niet meegeleverd.
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
              {plus.map(product => <KastKaart key={product.id} product={product} />)}
            </div>
          </section>
        )}

        {kasten.length === 0 && (
          <p className="text-gray-900 py-12 text-center">Er staan op dit moment geen kasten in deze serie.</p>
        )}

        {/* Eigen tekst per pagina: voor wie, welke modellen, welke maten */}
        {standaard.length > 0 && <KastenUitleg serie={gekozen?.slug} standaard={standaard} plus={plus} />}
      </div>
    </div>
  );
}
