/* eslint-disable @next/next/no-img-element */
import type { ComponentType, ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Activity,
  Archive,
  ArrowRight,
  ChevronDown,
  CircleCheck,
  CircleX,
  Coins,
  Droplet,
  Dumbbell,
  Mail,
  Phone,
  Ruler,
  ShieldCheck,
} from 'lucide-react';
import KastKaart from '@/components/KastKaart';
import { optimizedSrc, optimizedSrcSet } from '@/lib/optimizedImage';
import { prijs } from '@/lib/kast';
import { OPTIE_HOOG, kenmerkenVan, kortingVan, korteNaam, type KastProduct } from '@/lib/kastPagina';

// ============================================================
// Productpagina van een wasmachinekast: de secties onder het koopblok
// ------------------------------------------------------------
// De beschrijving met de gegevens, vergelijken met andere uitvoeringen, twee
// blokken over het gebruik, de banner met wat de kast kan hebben, andere
// kasten, veelgestelde vragen, retour en hulp. Bewust weinig tekst: elk
// gegeven staat één keer op de pagina, zonder kopjes boven de koppen.
// Alles wordt op de server opgebouwd; de uitklappers zijn gewone <details>,
// dus er is geen script voor nodig.
// ============================================================

const DONKER = '#292f3e';
const SALIE = '#d3dfdb';
const SALIE_LICHT = '#e6eeeb';

type Icoon = ComponentType<{ className?: string; strokeWidth?: number }>;

export default function KastProductSecties({
  product,
  vergelijk,
  anderen,
  vragen,
}: {
  product: KastProduct;
  vergelijk: KastProduct[];
  anderen: KastProduct[];
  /** De vragen bij deze kast; dezelfde lijst gaat als gestructureerde gegevens naar zoekmachines. */
  vragen: Array<{ vraag: string; antwoord: string }>;
}) {
  const { kast } = product;
  const naam = korteNaam(kast);
  const heeftHoog = (product.options || []).some(optie => optie.name === OPTIE_HOOG);
  const helft = Math.ceil(vragen.length / 2);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-28 space-y-16 md:space-y-24 mt-16 md:mt-24">
      {/* Over deze kast: de eigen omschrijving en de maten, zichtbaar op de pagina */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-3xl p-6 md:p-10">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
            Over de <span className="playfair-italic">{naam}</span>
          </h2>
          <div className="space-y-3 text-gray-900 leading-relaxed mt-4">
            {kast.beschrijving.map((alinea, index) => <p key={index}>{alinea}</p>)}
            {kast.letOp && <p className="font-medium">{kast.letOp}</p>}
          </div>
        </div>
        <div className="bg-white rounded-3xl p-6 md:p-10">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">Maten en gegevens</h2>
          <dl className="divide-y divide-gray-100 mt-4">
            {kenmerkenVan(kast, heeftHoog).map(regel => (
              <div key={regel.label} className="flex items-baseline justify-between gap-6 py-3">
                <dt className="text-sm text-gray-900">{regel.label}</dt>
                <dd className="text-sm font-semibold text-gray-900 text-right">{regel.waarde}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {vergelijk.length > 0 && <Vergelijk kasten={[product, ...vergelijk]} />}

      {/* Twee blokken over het gebruik */}
      <section className="space-y-12 md:space-y-20">
        <Blok
          titel={<>Minder <span className="playfair-italic">bukken</span> bij de was</>}
          tekst="De machine staat op werkhoogte. Bij het in- en uitladen zet je de wasmand op de uittrekbare plank."
          foto="/kasten/slide-wasmand.jpg"
          alt="Wasmand op de uittrekbare plank onder de wasmachine"
        />
        <Blok
          omgekeerd
          titel={<>Rust in je <span className="playfair-italic">wasruimte</span></>}
          tekst="Deuren en lades sluiten zacht. Antitrilpootjes houden de machine op zijn plek, ook tijdens het centrifugeren."
          foto="/kasten/slide-donker.jpg"
          alt="Antitrilpootjes onder een antraciet wasmachinekast"
        />
      </section>

      {/* Banner: wat de kast kan hebben */}
      <section className="foto-laadt relative rounded-3xl overflow-hidden min-h-[30rem] md:min-h-[26rem] flex items-end md:items-center">
        <Image src="/kasten/banner.jpg" alt="Wasmachinekast met wasmachine en droger in een donkere ruimte met zonlicht" fill sizes="(max-width: 1280px) 100vw, 1216px" className="object-cover object-[62%_center] md:object-[70%_center]" />
        <div className="relative m-3 md:m-8 w-full md:w-[30rem] rounded-2xl p-6 md:p-8" style={{ backgroundColor: SALIE_LICHT }}>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
            Gebouwd voor een <span className="playfair-italic">draaiende</span> wasmachine
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
            {([
              [Activity, 'Vangt trillingen op'],
              [ShieldCheck, 'Met kiepzekering'],
              [Droplet, 'Beschermd tegen vocht'],
              [Dumbbell, `Draagvermogen ${kast.draagvermogen}`],
            ] as Array<[Icoon, string]>).map(([Teken, tekst]) => (
              <div key={tekst}>
                <Teken className="w-6 h-6 text-gray-900" strokeWidth={1.7} />
                <p className="text-sm text-gray-900 leading-snug mt-2">{tekst}</p>
              </div>
            ))}
          </div>
          <Link href="/wasmachinekasten" prefetch={true} className="inline-flex items-center mt-7 px-6 py-3 rounded-full text-white font-semibold transition-opacity hover:opacity-90" style={{ backgroundColor: DONKER }}>
            Bekijk alle kasten
            <ArrowRight className="ml-2 w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Andere kasten */}
      {anderen.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">Andere <span className="playfair-italic">kasten</span></h2>
            <Link href="/wasmachinekasten" className="hidden md:flex items-center text-gray-900 font-medium text-sm">
              <span className="mr-2">Bekijk alle kasten</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="flex gap-3 md:gap-5 overflow-x-auto snap-x scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
            {anderen.map(ander => (
              <div key={ander.id} className="snap-start flex-shrink-0 w-[62%] sm:w-[42%] lg:w-[calc((100%-3.75rem)/4)]">
                <KastKaart product={ander} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Veelgestelde vragen */}
      <section className="max-w-5xl mx-auto">
        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6"><span className="playfair-italic">Veelgestelde</span> vragen</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
          {[vragen.slice(0, helft), vragen.slice(helft)].map((kolom, index) => (
            <div key={index} className="space-y-3">
              {kolom.map(({ vraag, antwoord }) => (
                <details key={vraag} className="group bg-white rounded-2xl">
                  <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none select-none font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
                    {vraag}
                    <ChevronDown className="w-4 h-4 flex-shrink-0 text-gray-900 group-open:rotate-180" />
                  </summary>
                  <p className="px-5 pb-5 text-sm text-gray-900 leading-relaxed">{antwoord}</p>
                </details>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 30 dagen retour */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        <div className="rounded-3xl p-8 md:p-14 flex flex-col justify-center" style={{ backgroundColor: SALIE }}>
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
            Probeer hem thuis, <span className="playfair-italic">zonder zorgen</span>
          </h2>
          <p className="text-gray-900 leading-relaxed mt-4">
            Je ziet pas in je eigen wasruimte of een kast echt past. Daarom heb je na ontvangst 30 dagen om te beslissen.
          </p>
        </div>
        <div className="foto-laadt relative rounded-3xl overflow-hidden min-h-[18rem] md:min-h-[24rem]">
          <Image src="/kasten/hero-zij.jpg" alt="Wasmand op de uittrekbare plank van een witte wasmachinekast" fill sizes="(max-width: 768px) 100vw, 608px" className="object-cover" />
        </div>
      </section>

      {/* Hulp */}
      <section className="text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-gray-900"><span className="playfair-italic">Hulp</span> nodig met kiezen?</h2>
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 mt-6">
          <a href="tel:+31850608618" className="flex items-center gap-3 text-left group">
            <span className="w-11 h-11 rounded-xl bg-white flex items-center justify-center"><Phone className="w-5 h-5 text-gray-900" /></span>
            <span className="font-bold text-gray-900 group-hover:underline">Bel 085 060 8618</span>
          </a>
          <Link href="/contact" className="flex items-center gap-3 text-left group">
            <span className="w-11 h-11 rounded-xl bg-white flex items-center justify-center"><Mail className="w-5 h-5 text-gray-900" /></span>
            <span className="font-bold text-gray-900 group-hover:underline">Stuur een bericht</span>
          </Link>
        </div>
      </section>
    </div>
  );
}

// ------------------------------------------------------------
// Vergelijk uitvoeringen
// ------------------------------------------------------------

function Vergelijk({ kasten }: { kasten: KastProduct[] }) {
  const ja = <CircleCheck className="w-5 h-5 mx-auto" style={{ color: '#16a34a' }} aria-label="Ja" />;
  const nee = <CircleX className="w-5 h-5 mx-auto text-gray-900" aria-label="Nee" />;
  const rijen: Array<{ icoon: Icoon; label: string; cel: (kast: KastProduct) => ReactNode }> = [
    {
      icoon: Coins,
      label: 'Prijs',
      cel: p => (
        <span className="inline-flex items-baseline flex-wrap justify-center gap-x-2">
          <span className="font-bold text-gray-900">{prijs(p.price)}</span>
          {kortingVan(p.price, p.compareAtPrice) > 0 && <span className="text-gray-900 line-through text-xs">{prijs(p.compareAtPrice as number)}</span>}
        </span>
      ),
    },
    { icoon: Ruler, label: 'Afmeting (BxH)', cel: p => p.kast.afmeting.replace(' (BxH)', '') },
    { icoon: Dumbbell, label: 'Draagvermogen', cel: p => p.kast.draagvermogen },
    { icoon: Archive, label: 'Extra zijkasten', cel: p => (p.kast.plus ? ja : nee) },
  ];
  // Eén kolom voor de namen van de rijen, daarna een kolom per kast.
  const kolommen = { gridTemplateColumns: `minmax(7.5rem, 0.9fr) repeat(${kasten.length}, minmax(9.75rem, 1fr))` };

  return (
    <section className="bg-white rounded-3xl p-3 md:p-4">
      {/* Telefoon: de titel boven de tabel; op desktop staat hij in het eerste vak */}
      <div className="md:hidden px-2 pt-3 pb-4">
        <h2 className="text-2xl font-bold text-gray-900 leading-tight">Vergelijk <span className="playfair-italic">uitvoeringen</span></h2>
        <p className="text-sm text-gray-900 mt-1">Schuif opzij voor de andere kasten.</p>
      </div>
      <div className="overflow-x-auto scrollbar-hide">
        <div className="min-w-max md:min-w-0">
          {/* Kop: titel en de kasten */}
          <div className="grid gap-x-3" style={kolommen}>
            <div>
              <div className="hidden md:block rounded-2xl p-5" style={{ backgroundColor: '#f6f7f5' }}>
                <p role="heading" aria-level={2} className="text-3xl font-bold text-gray-900 leading-tight">Vergelijk <span className="playfair-italic block">uitvoeringen</span></p>
              </div>
            </div>
            {kasten.map((p, index) => (
              <div key={p.id} className="text-center pb-4">
                <Link href={`/products/${p.handle}`} prefetch={true} className="foto-laadt block rounded-2xl overflow-hidden">
                  <img
                    src={optimizedSrc(p.image, 640)}
                    srcSet={optimizedSrcSet(p.image, [384, 640])}
                    sizes="(min-width: 1024px) 24vw, 11rem"
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </Link>
                <p className="font-bold text-gray-900 mt-3">{korteNaam(p.kast)}</p>
                <span className={`inline-block mt-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${index === 0 ? 'border-gray-900 text-gray-900' : 'border-gray-300 text-gray-900'}`}>
                  {index === 0 ? 'Deze kast' : p.kast.plus ? 'Met zijkasten' : `${p.kast.serie}-serie`}
                </span>
              </div>
            ))}
          </div>

          {/* Rijen */}
          {rijen.map(({ icoon: Teken, label, cel }) => (
            <div key={label} className="grid gap-x-3 items-center border-t border-gray-100 py-3 text-sm" style={kolommen}>
              <div className="flex items-center gap-2 md:gap-2.5 pl-2 text-[13px] md:text-sm text-gray-900">
                <Teken className="w-4 h-4 flex-shrink-0 text-gray-900" strokeWidth={1.8} />
                {label}
              </div>
              {kasten.map(p => <div key={p.id} className="text-center text-gray-900">{cel(p)}</div>)}
            </div>
          ))}

          {/* Knoppen */}
          <div className="grid gap-x-3 items-center border-t border-gray-100 pt-4 pb-2" style={kolommen}>
            <div />
            {kasten.map((p, index) => (
              <div key={p.id} className="text-center">
                {index === 0 ? (
                  <a href="#bestellen" className="inline-block px-6 py-2.5 rounded-full text-sm font-semibold text-white transition-opacity hover:opacity-90" style={{ backgroundColor: DONKER }}>
                    Bestellen
                  </a>
                ) : (
                  <Link href={`/products/${p.handle}`} prefetch={true} className="inline-block px-6 py-2.5 rounded-full text-sm font-semibold text-gray-900 transition-opacity hover:opacity-80" style={{ backgroundColor: SALIE }}>
                    Bekijken
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------
// Blok met tekst naast een foto
// ------------------------------------------------------------

function Blok({ titel, tekst, foto, alt, omgekeerd = false }: { titel: ReactNode; tekst: string; foto: string; alt: string; omgekeerd?: boolean }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-16 items-center">
      <div className={`md:px-8 ${omgekeerd ? 'md:order-2' : ''}`}>
        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">{titel}</h2>
        <p className="text-gray-900 leading-relaxed mt-4 max-w-md">{tekst}</p>
      </div>
      <div className={`foto-laadt relative rounded-3xl overflow-hidden aspect-[5/4] ${omgekeerd ? 'md:order-1' : ''}`}>
        <Image src={foto} alt={alt} fill sizes="(max-width: 768px) 100vw, 608px" className="object-cover" />
      </div>
    </div>
  );
}
