'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, ChevronRight, Plus, RotateCcw, Shield, ShoppingCart, Truck, X } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { useStickyCart } from '@/contexts/StickyCartContext';
import { KAST_VAST, prijs } from '@/lib/kast';
import {
  GREPEN,
  KLEUREN,
  RUIMTE_HOOGTE,
  cm,
  keuzesVoor,
  kolomHoogte,
  overzichtVan,
  uitvoeringVan,
  type Greep,
  type KastModule,
  type Kleur,
  type Kolom,
} from '@/lib/samensteller';
import type { Product } from '@/types';

// ============================================================
// De samensteller
// ------------------------------------------------------------
// Links het bouwvlak: de kolommen staan op schaal naast elkaar op de vloer.
// Met de plusvakken komt er links of rechts een kast bij, of een bovenkast op
// een kolom. Rechts de keuzes (kleur, greep), wat er gekozen is en de prijs.
// De regels over wat op wat past staan in src/lib/samensteller.ts.
// ============================================================

type Plek = { kolom: number | null; kant: 'links' | 'rechts' };

const VLAK = '#eef2f0';
const VLOER = '#dfe6e2';
const LIJN = '#9cafaa';
/** Ruimte onder de kasten voor de breedtemaat (pixels). */
const MAAT_ONDER = 34;

let teller = 0;
const nieuweSleutel = () => `kolom-${++teller}`;

export default function SamenstellerClient() {
  const [kolommen, setKolommen] = useState<Kolom[]>([]);
  const [kleur, setKleur] = useState<Kleur>('wit');
  const [greep, setGreep] = useState<Greep>('zwart');
  const [plek, setPlek] = useState<Plek | null>(null);
  const [wissen, setWissen] = useState(false);
  const [toegevoegd, setToegevoegd] = useState(false);
  const [vlakHoogte, setVlakHoogte] = useState(430);
  const [smal, setSmal] = useState(false);
  const { setStickyCartVisible } = useStickyCart();
  const addItemSilent = useCartStore(state => state.addItemSilent);
  const openCart = useCartStore(state => state.openCart);
  const bouwvlakRef = useRef<HTMLDivElement>(null);

  // Op een smal scherm is het bouwvlak lager, zodat de keuzes eronder in beeld blijven.
  useEffect(() => {
    const pasAan = () => {
      setVlakHoogte(window.innerWidth < 768 ? 300 : 430);
      setSmal(window.innerWidth < 1024);
    };
    pasAan();
    window.addEventListener('resize', pasAan);
    return () => window.removeEventListener('resize', pasAan);
  }, []);

  // Met de keuzelijst open scrolt de pagina eronder niet mee; Escape sluit hem.
  useEffect(() => {
    if (!plek) return;
    document.body.style.overflow = 'hidden';
    const opToets = (event: KeyboardEvent) => { if (event.key === 'Escape') setPlek(null); };
    window.addEventListener('keydown', opToets);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', opToets);
    };
  }, [plek]);

  const schaal = vlakHoogte / RUIMTE_HOOGTE;
  // Maten in hele pixels. Op halve pixels blijft er tussen twee kasten een haardunne
  // streep achtergrond zichtbaar; daarom ook: elke volgende kast één pixel over de vorige.
  const px = (centimeters: number) => Math.round(centimeters * schaal);
  const balkOnderaan = smal && kolommen.length > 0;

  // Staat de vaste balk met prijs en knop onderaan, dan gaat de WhatsApp-knop even weg.
  useEffect(() => {
    setStickyCartVisible(balkOnderaan);
    return () => setStickyCartVisible(false);
  }, [balkOnderaan, setStickyCartVisible]);

  const overzicht = useMemo(() => overzichtVan(kolommen, kleur, greep), [kolommen, kleur, greep]);
  const leeg = kolommen.length === 0;
  const korting = overzicht.was - overzicht.prijs;

  const wijzig = (nieuw: Kolom[]) => {
    setKolommen(nieuw);
    setToegevoegd(false);
    setWissen(false);
  };

  const voegToe = (module: KastModule) => {
    if (!plek) return;
    if (plek.kolom === null) {
      const kolom: Kolom = { sleutel: nieuweSleutel(), modules: [module] };
      wijzig(plek.kant === 'links' ? [kolom, ...kolommen] : [...kolommen, kolom]);
    } else {
      wijzig(kolommen.map((kolom, index) => (index === plek.kolom ? { ...kolom, modules: [...kolom.modules, module] } : kolom)));
    }
    setPlek(null);
    // Na het toevoegen het bouwvlak naar het midden schuiven (bij een brede combinatie).
    requestAnimationFrame(() => {
      const vlak = bouwvlakRef.current;
      if (vlak) vlak.scrollTo({ left: Math.max(0, (vlak.scrollWidth - vlak.clientWidth) / 2), behavior: 'smooth' });
    });
  };

  const verwijder = (kolomIndex: number, moduleIndex: number) => {
    // De onderkast weghalen haalt de hele kolom weg; een bovenkast alleen zichzelf en wat erop staat.
    wijzig(
      moduleIndex === 0
        ? kolommen.filter((_, index) => index !== kolomIndex)
        : kolommen.map((kolom, index) => (index === kolomIndex ? { ...kolom, modules: kolom.modules.slice(0, moduleIndex) } : kolom))
    );
  };

  const inWinkelwagen = () => {
    if (leeg || !overzicht.leverbaar) return;
    const kleurNaam = KLEUREN.find(optie => optie.waarde === kleur)?.naam ?? kleur;
    const greepNaam = GREPEN.find(optie => optie.waarde === greep)?.naam ?? greep;
    for (const kolom of kolommen) {
      for (const module of kolom.modules) {
        const uitvoering = uitvoeringVan(module, kleur, greep);
        if (!uitvoering) continue;
        const regel = {
          id: uitvoering.id,
          name: `${module.naam} ${cm(module.breedte)} × ${cm(module.hoogte)} cm`,
          price: uitvoering.prijs,
          compareAtPrice: uitvoering.was ?? undefined,
          description: 'Onderdeel van je eigen combinatie',
          image: uitvoering.foto,
          category: 'Kastonderdeel',
          stock: 99,
          rating: 0,
          reviews: 0,
          onderdeel: { code: module.code, sku: uitvoering.sku },
          variantTitle: `${kleurNaam} / greep ${greepNaam.toLowerCase()}`,
          selectedOptions: [
            { name: 'Kleur', value: kleurNaam },
            { name: 'Greep', value: greepNaam },
          ],
        };
        // Hetzelfde onderdeel twee keer in de combinatie wordt één regel met aantal 2.
        addItemSilent(regel as unknown as Product);
      }
    }
    setToegevoegd(true);
    openCart();
  };

  const keuzes = plek ? keuzesVoor(plek.kolom === null ? null : kolommen[plek.kolom] ?? null) : [];

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-28 lg:pb-16">
        {/* Kruimelpad */}
        <nav className="flex mb-4" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm">
            <li><Link href="/" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Home</Link></li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li><span className="text-gray-900 font-semibold">Zelf samenstellen</span></li>
          </ol>
        </nav>

        <div className="mb-6">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Stel je <span className="playfair-italic">eigen</span> wasmachinekast samen
          </h1>
          <p className="text-base md:text-lg text-gray-900 max-w-2xl">
            Zet kasten naast elkaar tot het past bij jouw ruimte. Kies de kleur en de greep, en je ziet meteen de maten en de prijs.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 items-start">
          {/* Bouwvlak */}
          <div className="lg:col-span-2 relative rounded-3xl overflow-hidden" style={{ backgroundColor: VLAK }}>
            <div className="absolute inset-x-0 bottom-0 h-[88px]" style={{ backgroundColor: VLOER }} aria-hidden="true" />

            {leeg ? (
              <div className="relative flex flex-col items-center justify-end pt-10 pb-[60px]" style={{ minHeight: vlakHoogte + 150 }}>
                <div className="flex items-end" aria-hidden="true">
                  {[68, 68, 68].map((breedte, index) => (
                    <div
                      key={index}
                      className="border-2 border-dashed rounded-lg -ml-0.5 first:ml-0"
                      style={{ width: breedte * schaal, height: 200 * schaal, borderColor: LIJN }}
                    />
                  ))}
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                  <p className="text-xl md:text-2xl font-bold text-gray-900 mb-1">Laten we beginnen</p>
                  <p className="text-sm text-gray-900 mb-5">Kies de eerste kast. Daarna bouw je links, rechts en naar boven verder.</p>
                  <button
                    type="button"
                    onClick={() => setPlek({ kolom: null, kant: 'rechts' })}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-white font-semibold shadow-lg transition-transform hover:scale-[1.03]"
                    style={{ backgroundColor: '#292f3e' }}
                  >
                    <Plus className="w-5 h-5" />
                    Voeg je eerste kast toe
                  </button>
                </div>
              </div>
            ) : (
              <div ref={bouwvlakRef} className="relative overflow-x-auto scrollbar-hide">
                <div className="flex items-end justify-center w-max min-w-full px-6 pt-10 pb-5" style={{ minHeight: vlakHoogte + 60 + MAAT_ONDER }}>
                  {/* Hoogtemaat */}
                  <div className="flex items-stretch gap-1.5 self-end mr-4" style={{ height: px(overzicht.hoogte), marginBottom: MAAT_ONDER }} aria-label={`Totale hoogte ${cm(overzicht.hoogte)} cm`}>
                    <span className="text-[11px] font-semibold text-gray-900 [writing-mode:vertical-rl] rotate-180 text-center">{cm(overzicht.hoogte)} cm</span>
                    <span className="w-2 border-y-2 border-l-2" style={{ borderColor: LIJN }} />
                  </div>

                  <div style={{ marginBottom: MAAT_ONDER }}>
                    <PlusVak
                      label="Kast links toevoegen"
                      breedte={Math.max(44, px(30))}
                      hoogte={px(Math.min(overzicht.hoogte, 200))}
                      onClick={() => setPlek({ kolom: null, kant: 'links' })}
                    />
                  </div>

                  <div className="flex flex-col">
                  <div className="flex items-end" role="list" aria-label="Jouw combinatie">
                    {kolommen.map((kolom, kolomIndex) => {
                      const boven = keuzesVoor(kolom);
                      const vrij = boven.length > 0 ? Math.max(RUIMTE_HOOGTE - kolomHoogte(kolom), Math.min(...boven.map(module => module.hoogte))) : 0;
                      return (
                        <div
                          key={kolom.sleutel}
                          role="listitem"
                          className="flex flex-col justify-end kolom-in"
                          style={{ width: px(kolom.modules[0].breedte) + (kolomIndex > 0 ? 1 : 0), marginLeft: kolomIndex > 0 ? -1 : 0 }}
                        >
                          {vrij > 0 && (
                            <PlusVak
                              label={`Bovenkast toevoegen op ${kolom.modules[0].naam.toLowerCase()}`}
                              hoogte={px(vrij)}
                              onClick={() => setPlek({ kolom: kolomIndex, kant: 'rechts' })}
                            />
                          )}
                          <div className="flex flex-col-reverse">
                            {kolom.modules.map((module, moduleIndex) => {
                              const uitvoering = uitvoeringVan(module, kleur, greep);
                              return (
                                <div
                                  key={moduleIndex}
                                  className="relative group/module"
                                  style={{ height: px(module.hoogte) + (moduleIndex > 0 ? 1 : 0), marginBottom: moduleIndex > 0 ? -1 : 0 }}
                                >
                                  {uitvoering ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={uitvoering.foto}
                                      alt={`${module.naam}, ${cm(module.breedte)} × ${cm(module.hoogte)} cm`}
                                      className={`w-full h-full object-fill select-none ${uitvoering.leverbaar ? '' : 'opacity-40'}`}
                                      draggable={false}
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-gray-200" />
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => verwijder(kolomIndex, moduleIndex)}
                                    aria-label={`${moduleIndex === 0 ? 'Kolom verwijderen' : 'Verwijderen'}: ${module.naam}`}
                                    className="absolute top-1 left-1 w-6 h-6 rounded-full bg-gray-900 text-white flex items-center justify-center shadow-md md:opacity-0 md:group-hover/module:opacity-100 focus:opacity-100 transition-opacity"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {/* Breedtemaat, direct onder de kasten */}
                  <div className="flex flex-col items-center justify-end" style={{ height: MAAT_ONDER }} aria-label={`Totale breedte ${cm(overzicht.breedte)} cm`}>
                    <span className="w-full h-2 border-x-2 border-b-2" style={{ borderColor: LIJN }} />
                    <span className="mt-1 text-[11px] font-semibold text-gray-900 whitespace-nowrap leading-none">{cm(overzicht.breedte)} cm</span>
                  </div>
                  </div>

                  <div style={{ marginBottom: MAAT_ONDER }}>
                    <PlusVak
                      label="Kast rechts toevoegen"
                      breedte={Math.max(44, px(30))}
                      hoogte={px(Math.min(overzicht.hoogte, 200))}
                      onClick={() => setPlek({ kolom: null, kant: 'rechts' })}
                    />
                  </div>
                  <div className="w-4 flex-shrink-0" aria-hidden="true" />
                </div>
              </div>
            )}
          </div>

          {/* Keuzes en prijs */}
          <aside className="bg-white rounded-3xl p-5 md:p-6 lg:sticky lg:top-24">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Jouw combinatie</h2>

            <div className="space-y-4">
              <Bolletjes titel="Kleur" opties={KLEUREN} gekozen={kleur} onKies={waarde => { setKleur(waarde); setToegevoegd(false); }} />
              <Bolletjes titel="Greep" opties={GREPEN} gekozen={greep} onKies={waarde => { setGreep(waarde); setToegevoegd(false); }} />
            </div>

            <div className="my-5 border-t border-gray-100" />

            {leeg ? (
              <p className="text-sm text-gray-900">Nog geen kasten gekozen.</p>
            ) : (
              <ul className="space-y-2">
                {kolommen.map((kolom, kolomIndex) =>
                  kolom.modules.map((module, moduleIndex) => {
                    const uitvoering = uitvoeringVan(module, kleur, greep);
                    return (
                      <li key={`${kolom.sleutel}-${moduleIndex}`} className={`flex items-center gap-3 text-sm ${moduleIndex > 0 ? 'pl-4' : ''}`}>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{module.naam}</p>
                          <p className="text-xs text-gray-900">{cm(module.breedte)} × {cm(module.hoogte)} cm · {module.code}</p>
                        </div>
                        <span className={`font-semibold whitespace-nowrap ${uitvoering?.leverbaar ? 'text-gray-900' : 'text-red-600'}`}>
                          {uitvoering?.leverbaar ? prijs(uitvoering.prijs) : 'Niet leverbaar'}
                        </span>
                        <button
                          type="button"
                          onClick={() => verwijder(kolomIndex, moduleIndex)}
                          aria-label={`Verwijderen: ${module.naam}`}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-gray-900 hover:text-gray-900 hover:bg-gray-100 transition-colors flex-shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            )}

            {!leeg && (
              <>
                <div className="my-5 border-t border-gray-100" />
                <div className="flex items-center justify-between text-sm text-gray-900 mb-3">
                  <span>Breedte {cm(overzicht.breedte)} cm</span>
                  <span>Hoogte {cm(overzicht.hoogte)} cm</span>
                  <span>Diepte 67,5 cm</span>
                </div>
                <div className="flex items-end justify-between gap-3">
                  <span className="text-sm text-gray-900">Totaal <span className="text-xs">incl. btw</span></span>
                  <div className="text-right">
                    {korting > 0.005 && overzicht.leverbaar && (
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-sm text-gray-900 line-through">{prijs(overzicht.was)}</span>
                        <span className="text-xs font-bold rounded-full px-2 py-0.5 text-white" style={{ backgroundColor: '#ff6b35' }}>−{prijs(korting)}</span>
                      </div>
                    )}
                    <span className="text-3xl font-bold text-gray-900">{overzicht.leverbaar ? prijs(overzicht.prijs) : '—'}</span>
                  </div>
                </div>
              </>
            )}

            {!overzicht.leverbaar && !leeg && (
              <p className="mt-3 text-sm text-red-600">
                Een van de gekozen kasten is in deze kleur of met deze greep niet leverbaar. Kies een andere uitvoering of haal die kast weg.
              </p>
            )}

            <button
              type="button"
              onClick={inWinkelwagen}
              disabled={leeg || !overzicht.leverbaar}
              className={`mt-5 w-full h-[52px] rounded-full font-semibold flex items-center justify-center gap-2 transition-colors ${
                leeg || !overzicht.leverbaar ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'text-white hover:opacity-90'
              }`}
              style={leeg || !overzicht.leverbaar ? undefined : { backgroundColor: '#292f3e' }}
            >
              {toegevoegd ? <Check className="w-5 h-5" /> : <ShoppingCart className="w-5 h-5" />}
              {toegevoegd ? 'Toegevoegd aan je winkelwagen' : 'In winkelwagen'}
            </button>

            {/* Trustpilot-logo onder de knop */}
            <div className="mt-3 flex justify-center">
              <Image src="/trustpilot-logo-zwart.png" alt="Trustpilot" width={485} height={120} className="h-5 w-auto" />
            </div>

            {overzicht.metAanrecht && (
              <p className="mt-3 text-xs text-gray-900">
                Op de lage onderkasten hoort een aanrechtblad. Dat wordt niet meegeleverd.
              </p>
            )}

            <div className="mt-4 flex items-center justify-between gap-3 text-xs text-gray-900 font-semibold">
              <span className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5" />Levertijd {KAST_VAST.levertijd}</span>
              <span className="flex items-center gap-1.5"><Shield className="w-3.5 h-3.5" />{KAST_VAST.garantie}</span>
            </div>

            {!leeg && (
              <div className="mt-4 text-center">
                {wissen ? (
                  <span className="text-xs text-gray-900">
                    Alle kasten weghalen?{' '}
                    <button type="button" onClick={() => wijzig([])} className="font-semibold text-red-600 underline">Ja, wissen</button>{' '}
                    <button type="button" onClick={() => setWissen(false)} className="font-semibold text-gray-900 underline">Nee</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setWissen(true)} className="inline-flex items-center gap-1.5 text-xs text-gray-900 hover:text-gray-900 transition-colors">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Opnieuw beginnen
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>

        {/* Liever kant-en-klaar */}
        <div className="mt-8 rounded-3xl bg-white p-6 md:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-gray-900">Liever een kant-en-klare opstelling?</h2>
            <p className="text-gray-900 mt-1">Sla het samenstellen over en kies uit de opstellingen die het vaakst passen.</p>
          </div>
          <Link
            href="/wasmachinekasten"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full text-white font-medium w-fit transition-all hover:opacity-90 flex-shrink-0"
            style={{ backgroundColor: '#9CAFAA' }}
          >
            Bekijk de kasten
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Op een smal scherm: prijs en knop vast onderaan */}
      {balkOnderaan && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-gray-200 pl-20 pr-4 py-3 flex items-center gap-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <div className="flex-1 min-w-0">
            <span className="block text-[11px] text-gray-900 leading-none">{cm(overzicht.breedte)} × {cm(overzicht.hoogte)} cm</span>
            <span className="text-xl font-bold text-gray-900">{overzicht.leverbaar ? prijs(overzicht.prijs) : '—'}</span>
          </div>
          <button
            type="button"
            onClick={inWinkelwagen}
            disabled={!overzicht.leverbaar}
            className={`h-12 px-5 rounded-full font-semibold flex items-center gap-2 ${overzicht.leverbaar ? 'text-white' : 'bg-gray-200 text-gray-400'}`}
            style={overzicht.leverbaar ? { backgroundColor: '#292f3e' } : undefined}
          >
            <ShoppingCart className="w-4 h-4" />
            In winkelwagen
          </button>
        </div>
      )}

      {/* Keuzelijst */}
      {plek && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center keuze-achtergrond" role="dialog" aria-modal="true" aria-label={plek.kolom === null ? 'Voeg een kast toe' : 'Voeg een bovenkast toe'}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setPlek(null)} />
          <div className="relative bg-white w-full sm:max-w-4xl sm:mx-4 rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col keuze-paneel">
            <div className="flex items-center justify-between px-5 md:px-8 py-4 border-b border-gray-100">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-900">{plek.kolom === null ? 'Kasten' : 'Bovenkasten'}</p>
                <h2 className="text-lg md:text-xl font-bold text-gray-900">
                  {plek.kolom === null ? 'Voeg een kast toe aan je combinatie' : 'Voeg een bovenkast toe'}
                </h2>
              </div>
              <button type="button" onClick={() => setPlek(null)} aria-label="Sluiten" className="w-10 h-10 rounded-full flex items-center justify-center text-gray-900 hover:text-gray-900 hover:bg-gray-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 md:px-8 py-5">
              {keuzes.length === 0 ? (
                <p className="text-gray-900 py-8 text-center">Er past hier geen kast meer bij de breedte en de hoogte die over is.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
                  {keuzes.map(module => {
                    const uitvoering = uitvoeringVan(module, kleur, greep);
                    const kan = !!uitvoering?.leverbaar;
                    const bespaar = uitvoering?.was ? uitvoering.was - uitvoering.prijs : 0;
                    return (
                      <button
                        key={module.code}
                        type="button"
                        disabled={!kan}
                        onClick={() => voegToe(module)}
                        className={`group text-left rounded-2xl p-3 transition-shadow ${kan ? 'hover:shadow-lg cursor-pointer' : 'opacity-60 cursor-not-allowed'}`}
                        style={{ backgroundColor: '#f6f7f5' }}
                      >
                        <div className="relative rounded-xl h-44 md:h-60 flex items-end justify-center overflow-hidden pt-4" style={{ backgroundColor: VLAK }}>
                          <div className="absolute inset-x-0 bottom-0 h-5" style={{ backgroundColor: VLOER }} />
                          {bespaar > 0.005 && (
                            <span className="absolute top-2 left-2 text-[11px] font-bold rounded-full px-2 py-0.5 text-white" style={{ backgroundColor: '#ff6b35' }}>
                              −{prijs(Math.round(bespaar))}
                            </span>
                          )}
                          {uitvoering && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={uitvoering.foto}
                              alt={module.naam}
                              className="relative w-auto transition-transform duration-300 group-hover:scale-[1.04] origin-bottom mb-1.5"
                              // Alle kasten op dezelfde schaal, zodat je het verschil in maat ziet.
                              style={{ height: `${(module.hoogte / 200) * 100}%`, aspectRatio: `${module.breedte} / ${module.hoogte}` }}
                            />
                          )}
                        </div>
                        <div className="pt-3 px-1">
                          <p className="font-bold text-gray-900 leading-tight">{module.naam}</p>
                          <p className="text-xs text-gray-900 mt-0.5">{cm(module.breedte)} × {cm(module.hoogte)} cm · {module.code}</p>
                          <p className="text-xs text-gray-900 mt-1 line-clamp-2 min-h-[2rem]">{module.uitleg}</p>
                          <div className="flex items-baseline gap-2 mt-2">
                            <span className="text-lg font-bold" style={{ color: '#ff6b35' }}>{uitvoering ? prijs(uitvoering.prijs) : '—'}</span>
                            {uitvoering?.was && <span className="text-xs text-gray-900 line-through">{prijs(uitvoering.was)}</span>}
                          </div>
                          <span
                            className={`mt-3 flex items-center justify-center gap-1.5 w-full py-2.5 rounded-full text-sm font-semibold ${kan ? 'text-white' : 'bg-gray-200 text-gray-900'}`}
                            style={kan ? { backgroundColor: '#292f3e' } : undefined}
                          >
                            {kan ? <><Plus className="w-4 h-4" />Toevoegen</> : 'Niet leverbaar'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes kolomIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .kolom-in { animation: kolomIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) backwards; }
        @keyframes keuzeAchtergrond { from { opacity: 0; } to { opacity: 1; } }
        @keyframes keuzePaneel {
          from { opacity: 0; transform: translateY(16px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .keuze-achtergrond { animation: keuzeAchtergrond 0.2s ease-out both; }
        .keuze-paneel { animation: keuzePaneel 0.3s cubic-bezier(0.22, 1, 0.36, 1) both; }
      `}</style>
    </div>
  );
}

/** Een gestippeld vak met een plus: hier kan een kast bij. */
function PlusVak({ label, hoogte, breedte, onClick }: { label: string; hoogte: number; breedte?: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="group/plus flex items-center justify-center border-2 border-dashed rounded-lg transition-colors hover:bg-white/60 flex-shrink-0"
      style={{ height: Math.max(36, hoogte), width: breedte ?? '100%', borderColor: LIJN }}
    >
      <span className="w-7 h-7 rounded-full bg-white shadow flex items-center justify-center text-gray-900 transition-transform group-hover/plus:scale-110">
        <Plus className="w-4 h-4" />
      </span>
    </button>
  );
}

/** Ronde kleurbolletjes voor kleur en greep. */
function Bolletjes<T extends string>({ titel, opties, gekozen, onKies }: {
  titel: string;
  opties: Array<{ waarde: T; naam: string; tint: string }>;
  gekozen: T;
  onKies: (waarde: T) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm font-semibold text-gray-900">{titel}</span>
        <span className="text-sm text-gray-900">{opties.find(optie => optie.waarde === gekozen)?.naam}</span>
      </div>
      <div className="flex gap-3">
        {opties.map(optie => {
          const actief = optie.waarde === gekozen;
          const licht = optie.tint === '#FFFFFF' || optie.tint === '#C9CCD1';
          return (
            <button
              key={optie.waarde}
              type="button"
              onClick={() => onKies(optie.waarde)}
              aria-label={`${titel}: ${optie.naam}`}
              aria-pressed={actief}
              title={optie.naam}
              className={`relative w-11 h-11 rounded-full transition-all ${actief ? 'ring-2 ring-gray-900 ring-offset-2 scale-110' : 'ring-1 ring-gray-200 hover:ring-gray-400'}`}
              style={{ backgroundColor: optie.tint }}
            >
              {actief && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <Check className={`w-5 h-5 ${licht ? 'text-gray-900' : 'text-white'}`} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
