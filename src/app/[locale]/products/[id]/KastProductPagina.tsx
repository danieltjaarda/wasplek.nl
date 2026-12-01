'use client';

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowUpFromLine,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Droplets,
  Feather,
  GripHorizontal,
  Info,
  Layers,
  RotateCcw,
  Ruler,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Vibrate,
  Wrench,
} from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { useStickyCart } from '@/contexts/StickyCartContext';
import { useMarketingConsent } from '@/contexts/CookieConsentContext';
import { useMetaPixelTracking } from '@/lib/metaPixel';
import { useGTMDataLayer } from '@/components/GoogleTagManager';
import GA4ViewItemTracker from '@/components/GA4ViewItemTracker';
import { trackAddToCart as trackTripleWhaleAddToCart } from '@/lib/tripleWhale';
import { findVariant, isVariantAvailable, selectOption, type Selection } from '@/lib/variantSelection';
import { optimizedSrc, optimizedSrcSet } from '@/lib/optimizedImage';
import { KAST_VAST, prijs, uitsnedeVoor } from '@/lib/kast';
import {
  HOOG_EXTRA_CM,
  KAST_MATERIALEN,
  KAST_UITKLAPPERS,
  OPTIE_GREEP,
  OPTIE_HOOG,
  OPTIE_KLEUR,
  galerijVan,
  kortingVan,
  korteNaam,
  matenVan,
  pluspuntenVan,
  rondBedrag,
  type KastProduct,
} from '@/lib/kastPagina';
import type { Product, ProductImage, ProductVariant } from '@/types';

// ============================================================
// Productpagina van een wasmachinekast: foto's en koopblok
// ------------------------------------------------------------
// Links de foto's van de gekozen uitvoering, rechts alles om te bestellen:
// prijs, kleur en greep, de extra hoge bovenkast, de knop, levertijd en maten,
// grotere kasten uit dezelfde serie, de uitklappers met iconen en de
// materialen. Bewust weinig tekst: de beschrijving en de gegevens staan één
// keer, in de secties eronder (KastProductSecties.tsx).
// De indeling volgt de productpagina van wasdroom.com, in onze eigen stijl.
// ============================================================

const DONKER = '#292f3e';
const SALIE = '#d3dfdb';
const SALIE_LICHT = '#e6eeeb';

/** Een grotere kast uit dezelfde serie, voor het lijstje onder de maten. */
export interface KastTip {
  handle: string;
  naam: string;
  prijs: number;
  foto: string;
}

type Icoon = ComponentType<{ className?: string; strokeWidth?: number }>;

const ICOON_UITKLAPPER: Record<(typeof KAST_UITKLAPPERS)[number]['sleutel'], Icoon> = {
  levering: Truck,
  onderhoud: Droplets,
  montage: Wrench,
  softclose: Feather,
};

const ICOON_MATERIAAL: Record<(typeof KAST_MATERIALEN)[number]['sleutel'], Icoon> = {
  kast: Layers,
  pootjes: Vibrate,
  steunen: ChevronsUpDown,
  greep: GripHorizontal,
  gasveer: ArrowUpFromLine,
};

/** Het nummer aan het eind van een variant-id ("gid://shopify/ProductVariant/123" -> "123"). */
const kortId = (id?: string) => id?.split('/').pop() || '';

/** De keuzes van een variant als naam -> waarde. */
function keuzeVan(variant?: ProductVariant): Selection {
  const keuze: Selection = {};
  for (const optie of variant?.selectedOptions || []) keuze[optie.name] = optie.value;
  return keuze;
}

/**
 * Een rij vakken die zijwaarts schuift en per vak vastklikt (foto's, materialen).
 * Geeft terug welk vak in beeld is en een functie om naar een vak te schuiven.
 */
function useBaan(aantal: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [actief, setActief] = useState(0);
  const naar = (index: number) => {
    const baan = ref.current;
    if (!baan || aantal === 0) return;
    const doel = ((index % aantal) + aantal) % aantal;
    baan.scrollTo({ left: doel * baan.clientWidth, behavior: 'smooth' });
  };
  const bijSchuiven = () => {
    const baan = ref.current;
    if (!baan || baan.clientWidth === 0) return;
    setActief(Math.min(aantal - 1, Math.max(0, Math.round(baan.scrollLeft / baan.clientWidth))));
  };
  return { ref, actief, naar, bijSchuiven };
}

export default function KastProductPagina({
  product,
  upgrades,
  initialVariantId,
}: {
  product: KastProduct;
  upgrades: KastTip[];
  initialVariantId?: string | null;
}) {
  const { kast } = product;
  const naam = korteNaam(kast);
  const varianten = useMemo(() => product.variants || [], [product.variants]);
  const opties = product.options || [];
  const kleuren = opties.find(optie => optie.name === OPTIE_KLEUR)?.values ?? [];
  const grepen = opties.find(optie => optie.name === OPTIE_GREEP)?.values ?? [];
  const heeftHoog = opties.some(optie => optie.name === OPTIE_HOOG);

  // De gekozen uitvoering: die uit de link, anders de eerste die leverbaar is.
  const [keuze, setKeuze] = useState<Selection>(() => {
    const uitLink = initialVariantId ? varianten.find(v => v.id === initialVariantId || kortId(v.id) === initialVariantId) : undefined;
    return keuzeVan(uitLink || varianten.find(isVariantAvailable) || varianten[0]);
  });
  const zelfGekozen = useRef(false);
  const variant = (findVariant(product, keuze) as ProductVariant | undefined) || varianten[0];
  const leverbaar = isVariantAvailable(variant);
  const metHoog = keuze[OPTIE_HOOG] === 'Ja';

  const bedrag = variant?.price ?? product.price;
  const was = variant?.compareAtPrice ?? null;
  const korting = kortingVan(bedrag, was);
  const fotos = useMemo(() => galerijVan(product, variant), [product, variant]);

  const kies = (optie: string, waarde: string) => {
    zelfGekozen.current = true;
    setKeuze(huidig => selectOption(product, huidig, optie, waarde));
  };

  /** De uitvoering die je krijgt als je alleen deze ene keuze verandert. */
  const variantMet = (optie: string, waarde: string) => findVariant(product, { ...keuze, [optie]: waarde }) as ProductVariant | undefined;
  /** Foto voor een keuzevakje: de kast los van de kamer als die uitsnede er is, anders de foto zelf. */
  const fotoVan = (v?: ProductVariant) => {
    const foto = v?.image?.url || product.image;
    return uitsnedeVoor(foto) || foto;
  };
  const meerprijsHoog = heeftHoog ? (variantMet(OPTIE_HOOG, 'Ja')?.price ?? 0) - (variantMet(OPTIE_HOOG, 'Nee')?.price ?? 0) : 0;

  // De link volgt de gekozen uitvoering, zodat je hem kunt delen. Via de
  // geschiedenis van de browser: de router zou de hele pagina opnieuw ophalen.
  useEffect(() => {
    if (!zelfGekozen.current || !variant) return;
    const adres = new URL(window.location.href);
    if (adres.searchParams.get('variant') === kortId(variant.id)) return;
    adres.searchParams.set('variant', kortId(variant.id));
    window.history.replaceState(window.history.state, '', adres.toString());
  }, [variant]);

  // ---------- Meten (alleen met toestemming voor marketingcookies) ----------
  const toestemming = useMarketingConsent();
  const { trackViewContent, trackAddToCart } = useMetaPixelTracking(toestemming);
  const { pushAddToCart } = useGTMDataLayer();
  const bekeken = useRef<string | null>(null);
  useEffect(() => {
    if (!toestemming || !variant || bekeken.current === variant.id) return;
    bekeken.current = variant.id;
    trackViewContent({
      content_type: 'product',
      content_ids: [kortId(variant.id) || product.id],
      content_name: product.name,
      content_category: 'Wasmachinekast',
      value: variant.price,
      currency: 'EUR',
    });
  }, [toestemming, variant, product.id, product.name, trackViewContent]);

  // ---------- Winkelwagen ----------
  const addItem = useCartStore(state => state.addItem);
  const [toegevoegd, setToegevoegd] = useState(false);
  const inWinkelwagen = () => {
    if (!variant || !leverbaar) return;
    const gekozen = (variant.selectedOptions || []).map(({ name, value }) => ({ name, value }));
    const artikel = {
      ...product,
      id: variant.id,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice ?? undefined,
      image: fotos[0]?.url || product.image,
      variantTitle: gekozen.map(optie => optie.value).join(' / ') || undefined,
      selectedOptions: gekozen,
    } as Product;

    if (toestemming) {
      trackAddToCart({
        content_type: 'product',
        content_ids: [kortId(variant.id) || product.id],
        content_name: product.name,
        content_category: 'Wasmachinekast',
        value: variant.price,
        currency: 'EUR',
        quantity: 1,
      });
      pushAddToCart('EUR', variant.price, [{ item_id: product.id, item_name: product.name, item_category: 'Wasmachinekast', price: variant.price, quantity: 1 }]);
      trackTripleWhaleAddToCart({ item: product.id, q: 1, v: variant.id });
    }

    addItem(artikel);
    setToegevoegd(true);
    window.setTimeout(() => setToegevoegd(false), 2500);
  };

  // ---------- Vaste balk onderaan zodra de knop uit beeld is ----------
  const knop = useRef<HTMLButtonElement>(null);
  const [knopInBeeld, setKnopInBeeld] = useState(true);
  const { setStickyCartVisible } = useStickyCart();
  useEffect(() => {
    const element = knop.current;
    if (!element) return;
    const kijker = new IntersectionObserver(([waarneming]) => setKnopInBeeld(waarneming.isIntersecting), { threshold: 0.2 });
    kijker.observe(element);
    return () => kijker.disconnect();
  }, []);
  const balk = !knopInBeeld;
  useEffect(() => {
    // Zolang de balk er staat, maakt de WhatsApp-knop rechtsonder plaats.
    setStickyCartVisible(balk);
    return () => setStickyCartVisible(false);
  }, [balk, setStickyCartVisible]);

  const maten = matenVan(kast, metHoog);
  const knopTekst = !leverbaar ? 'Niet leverbaar' : toegevoegd ? 'Toegevoegd aan je winkelwagen' : 'In winkelwagen';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
      <GA4ViewItemTracker product={{ id: product.id, name: product.name, price: bedrag, currency: 'EUR', category: 'Wasmachinekast' }} />

      {/* Kruimelpad */}
      <nav className="flex mb-4" aria-label="Breadcrumb">
        <ol className="flex items-center flex-wrap gap-x-1.5 sm:gap-x-2 gap-y-1 text-xs sm:text-sm">
          <li><Link href="/" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Home</Link></li>
          <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
          <li><Link href="/wasmachinekasten" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Wasmachinekasten</Link></li>
          <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
          <li><Link href={`/wasmachinekasten/${kast.serie.toLowerCase()}`} className="text-gray-900 hover:text-gray-900 transition-colors font-medium">{kast.serie}</Link></li>
          <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
          <li><span className="text-gray-900 font-semibold">{naam}</span></li>
        </ol>
      </nav>

      {/* Op de telefoon: naam, foto's, de rest. Op desktop: foto's links, naam en de rest rechts. */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] gap-x-10 gap-y-4 lg:gap-y-0 lg:grid-rows-[auto_1fr] items-start">
        {/* Naam */}
        <div className="lg:col-start-2 lg:row-start-1 lg:mb-3">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-gray-900 mb-1">
            {kast.serie}-serie{kast.plus ? ' · met zijkasten' : ''}
          </p>
          <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 leading-tight">Wasmachinekast {naam}</h1>
        </div>

        {/* Foto's */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-24">
          <Galerij key={variant?.id} fotos={fotos} naam={`${product.name}${variant ? `, ${variant.title}` : ''}`} korting={korting} />
        </div>

        {/* Koopblok */}
        <div id="bestellen" className="min-w-0 scroll-mt-28 lg:col-start-2 lg:row-start-2">
          {/* Prijs */}
          <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
            <span className="text-3xl font-bold text-gray-900">{prijs(bedrag)}</span>
            {korting > 0 && was && (
              <>
                <span className="text-lg text-gray-900 line-through">{prijs(was)}</span>
                <span className="text-xs font-bold text-white px-2.5 py-1 rounded-full" style={{ backgroundColor: DONKER }}>−{prijs(korting)}</span>
              </>
            )}
          </div>

          {/* Eén zin over deze kast; de hele beschrijving staat onder het koopblok */}
          <p className="mt-3 text-gray-900 leading-relaxed">{kast.tagline ? `${kast.tagline}.` : kast.beschrijving[0]}</p>

          {/* Pluspunten */}
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
            {pluspuntenVan(kast).map(punt => (
              <li key={punt} className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
                <span className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: SALIE }}>
                  <Check className="w-2.5 h-2.5 text-gray-900" strokeWidth={3.5} />
                </span>
                {punt}
              </li>
            ))}
          </ul>

          {/* Kleur en greep */}
          <div className="mt-6 grid grid-cols-2 gap-4">
            {kleuren.length > 0 && (
              <div>
                <p className="text-sm text-gray-900 mb-2">Kleur: <span className="font-semibold text-gray-900">{keuze[OPTIE_KLEUR]}</span></p>
                <div className="flex gap-2">
                  {kleuren.map(kleur => (
                    <Keuzevak key={kleur} titel={kleur} gekozen={keuze[OPTIE_KLEUR] === kleur} leverbaar={isVariantAvailable(variantMet(OPTIE_KLEUR, kleur))} onClick={() => kies(OPTIE_KLEUR, kleur)}>
                      <KastFoto src={fotoVan(variantMet(OPTIE_KLEUR, kleur))} />
                    </Keuzevak>
                  ))}
                </div>
              </div>
            )}
            {grepen.length > 0 && (
              <div>
                <p className="text-sm text-gray-900 mb-2">Handgreep: <span className="font-semibold text-gray-900">{keuze[OPTIE_GREEP]}</span></p>
                <div className="flex gap-2">
                  {grepen.map(greep => (
                    <Keuzevak key={greep} titel={greep} gekozen={keuze[OPTIE_GREEP] === greep} leverbaar={isVariantAvailable(variantMet(OPTIE_GREEP, greep))} onClick={() => kies(OPTIE_GREEP, greep)}>
                      <GreepTekening zilver={/zilver|rvs|chroom/i.test(greep)} />
                    </Keuzevak>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Extra hoge bovenkast */}
          {heeftHoog && (
            <div className="mt-5">
              <button
                type="button"
                role="switch"
                aria-checked={metHoog}
                onClick={() => kies(OPTIE_HOOG, metHoog ? 'Nee' : 'Ja')}
                className={`w-full flex items-center gap-3 text-left bg-white rounded-2xl p-3 border-2 transition-colors ${metHoog ? 'border-gray-900' : 'border-transparent'}`}
              >
                <span className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0" style={{ backgroundColor: SALIE_LICHT }}>
                  <KastFoto src={fotoVan(variantMet(OPTIE_HOOG, 'Ja'))} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-gray-900 leading-tight">Extra hoge bovenkast</span>
                  <span className="block text-sm text-gray-900 mt-0.5">{HOOG_EXTRA_CM} cm hoger{meerprijsHoog > 0 ? ` · + ${prijs(meerprijsHoog)}` : ''}</span>
                </span>
                <span className="relative w-12 h-7 rounded-full flex-shrink-0 transition-colors" style={{ backgroundColor: metHoog ? DONKER : '#d1d5db' }} aria-hidden="true">
                  <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow" style={{ transform: metHoog ? 'translateX(20px)' : 'none' }} />
                </span>
              </button>
            </div>
          )}

          {/* Knop */}
          <button
            ref={knop}
            type="button"
            onClick={inWinkelwagen}
            disabled={!leverbaar}
            className={`mt-6 w-full h-14 rounded-full font-semibold text-base flex items-center justify-center gap-2 transition-opacity ${leverbaar ? 'text-white hover:opacity-90' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
            style={leverbaar ? { backgroundColor: DONKER } : undefined}
          >
            {toegevoegd ? <Check className="w-5 h-5" /> : <ShoppingCart className="w-5 h-5" />}
            {knopTekst}
          </button>
          <div className="mt-3 flex justify-center">
            <Image src="/trustpilot-logo-zwart.png" alt="Trustpilot" width={485} height={120} className="h-5 w-auto" />
          </div>

          {/* Levertijd, garantie, retour */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[
              { icoon: Truck, vet: KAST_VAST.levertijd, tekst: 'levertijd' },
              { icoon: ShieldCheck, vet: '10 jaar', tekst: 'garantie' },
              { icoon: RotateCcw, vet: '30 dagen', tekst: 'retourtermijn' },
            ].map(({ icoon: Icoon, vet, tekst }) => (
              <div key={tekst} className="rounded-xl px-2 py-3 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2.5 text-center sm:text-left" style={{ backgroundColor: SALIE }}>
                <Icoon className="w-5 h-5 flex-shrink-0 text-gray-900" strokeWidth={1.8} />
                <span className="text-xs leading-tight text-gray-900"><span className="block font-bold text-gray-900 whitespace-nowrap">{vet}</span>{tekst}</span>
              </div>
            ))}
          </div>

          {/* Maten */}
          <div className="mt-2 rounded-xl p-2.5 flex items-center gap-2" style={{ backgroundColor: SALIE }}>
            <span className="hidden sm:flex w-9 h-9 rounded-full bg-white items-center justify-center flex-shrink-0">
              <Ruler className="w-4 h-4 text-gray-900" />
            </span>
            {maten.map(maat => (
              <div key={maat.label} className="flex-1 min-w-0 bg-white rounded-lg py-2 px-1 text-center">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-gray-900">{maat.label}</span>
                <span className="block text-sm font-bold text-gray-900 whitespace-nowrap">{maat.waarde}</span>
              </div>
            ))}
          </div>
          {kast.letOp && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-gray-900">
              <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              {kast.letOp}
            </p>
          )}

          {/* Grotere kasten uit dezelfde serie */}
          {upgrades.length > 0 && (
            <div className="mt-5 bg-white rounded-2xl px-4 divide-y divide-gray-100">
              {upgrades.map(tip => (
                <Link key={tip.handle} href={`/products/${tip.handle}`} prefetch={true} className="group flex items-center gap-3 py-3.5">
                  <img src={optimizedSrc(tip.foto, 128)} alt="" loading="lazy" className="foto-laadt w-14 h-14 rounded-xl object-cover flex-shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-gray-900 leading-tight">{tip.naam}</span>
                    <span className="block text-sm text-gray-900">{prijs(tip.prijs)}</span>
                  </span>
                  <span className="px-4 py-2 rounded-full text-sm font-semibold text-white flex-shrink-0 transition-opacity group-hover:opacity-90" style={{ backgroundColor: DONKER }}>
                    Bekijk
                  </span>
                </Link>
              ))}
            </div>
          )}

          {/* Uitklappers */}
          <div className="mt-5 bg-white rounded-2xl overflow-hidden">
            {KAST_UITKLAPPERS.map(blok => (
              <Uitklapper key={blok.sleutel} icoon={ICOON_UITKLAPPER[blok.sleutel]} titel={blok.titel}>
                {blok.alineas.map((alinea, index) => <p key={index}>{alinea}</p>)}
              </Uitklapper>
            ))}
          </div>

          {/* Materialen en constructie */}
          <Materialen />
        </div>
      </div>

      {/* Vaste balk onderaan zodra de knop uit beeld is */}
      {balk && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-gray-200" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <div className="max-w-7xl mx-auto pl-20 pr-4 sm:pr-6 lg:pr-8 min-[1480px]:pl-8 pt-3 flex items-center gap-3">
            {fotos[0] && <img src={optimizedSrc(fotos[0].url, 128)} alt="" className="foto-laadt hidden lg:block w-12 h-12 rounded-lg object-cover flex-shrink-0" />}
            <div className="flex-1 min-w-0">
              <span className="block text-xs text-gray-900 leading-none truncate">{naam}{variant ? ` · ${keuze[OPTIE_KLEUR] ?? ''}` : ''}</span>
              <span className="flex items-baseline gap-2">
                <span className="text-xl font-bold text-gray-900">{prijs(bedrag)}</span>
                {korting > 0 && was && <span className="hidden sm:inline text-sm text-gray-900 line-through">{prijs(was)}</span>}
              </span>
            </div>
            <button
              type="button"
              onClick={inWinkelwagen}
              disabled={!leverbaar}
              className={`h-12 px-5 sm:px-8 rounded-full font-semibold flex items-center gap-2 flex-shrink-0 ${leverbaar ? 'text-white' : 'bg-gray-200 text-gray-400'}`}
              style={leverbaar ? { backgroundColor: DONKER } : undefined}
            >
              {toegevoegd ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
              {toegevoegd ? 'Toegevoegd' : leverbaar ? 'In winkelwagen' : 'Niet leverbaar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------
// Foto's
// ------------------------------------------------------------

/** De foto's van de gekozen uitvoering: grote foto die je kunt vegen, met pijlen en kleine foto's eronder. */
function Galerij({ fotos, naam, korting }: { fotos: ProductImage[]; naam: string; korting: number }) {
  const { ref, actief, naar, bijSchuiven } = useBaan(fotos.length);
  const meerdere = fotos.length > 1;

  return (
    <div>
      <div className="relative rounded-2xl overflow-hidden bg-[#eceeeb]">
        <div ref={ref} onScroll={bijSchuiven} className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide">
          {fotos.map((foto, index) => (
            <div key={foto.url} className="foto-laadt min-w-full snap-center aspect-[4/3]">
              <img
                src={optimizedSrc(foto.url, 1080)}
                srcSet={optimizedSrcSet(foto.url, [640, 828, 1080, 1200])}
                sizes="(min-width: 1024px) 52vw, 100vw"
                alt={index === 0 ? naam : `${naam}, foto ${index + 1}`}
                loading={index === 0 ? 'eager' : 'lazy'}
                fetchPriority={index === 0 ? 'high' : undefined}
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>

        {korting > 0 && (
          <span className="absolute top-3 left-3 sm:top-4 sm:left-4 flex flex-col items-center justify-center w-16 h-16 sm:w-[4.5rem] sm:h-[4.5rem] rounded-full text-white leading-none pointer-events-none" style={{ backgroundColor: DONKER }}>
            <span className="text-base sm:text-lg font-bold">{rondBedrag(korting)}</span>
            <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">korting</span>
          </span>
        )}

        {meerdere && (
          <>
            <button type="button" onClick={() => naar(actief - 1)} aria-label="Vorige foto" className="hidden sm:flex absolute left-4 bottom-4 w-10 h-10 rounded-full bg-white shadow items-center justify-center text-gray-900 hover:bg-gray-100 transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button type="button" onClick={() => naar(actief + 1)} aria-label="Volgende foto" className="hidden sm:flex absolute right-4 bottom-4 w-10 h-10 rounded-full bg-white shadow items-center justify-center text-gray-900 hover:bg-gray-100 transition-colors">
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {meerdere && (
        <>
          {/* Telefoon: streepjes */}
          <div className="flex gap-1 mt-2 lg:hidden" aria-hidden="true">
            {fotos.map((foto, index) => (
              <span key={foto.url} className="h-1 flex-1 rounded-full transition-colors" style={{ backgroundColor: index === actief ? DONKER : '#dfe3df' }} />
            ))}
          </div>
          {/* Desktop: kleine foto's */}
          <div className="hidden lg:flex gap-2.5 mt-3 overflow-x-auto scrollbar-hide">
            {fotos.map((foto, index) => (
              <button
                key={foto.url}
                type="button"
                onClick={() => naar(index)}
                aria-label={`Foto ${index + 1}`}
                aria-current={index === actief}
                className={`foto-laadt flex-shrink-0 rounded-xl overflow-hidden border-2 transition-colors ${index === actief ? 'border-gray-900' : 'border-transparent hover:border-gray-300'}`}
                style={{ width: 'calc((100% - 3.125rem) / 6)' }}
              >
                <img src={optimizedSrc(foto.url, 256)} alt="" loading="lazy" decoding="async" className="w-full aspect-[4/3] object-cover" />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------
// Keuzes
// ------------------------------------------------------------

/** Eén vakje van kleur of greep. */
function Keuzevak({ titel, gekozen, leverbaar, onClick, children }: { titel: string; gekozen: boolean; leverbaar: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={leverbaar ? titel : `${titel}: niet leverbaar`}
      aria-label={titel}
      aria-pressed={gekozen}
      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 transition-colors ${gekozen ? 'border-gray-900' : 'border-transparent hover:border-gray-300'} ${leverbaar ? '' : 'opacity-40'}`}
      style={{ backgroundColor: SALIE_LICHT }}
    >
      {children}
    </button>
  );
}

/** De kast in een klein vakje: de foto is van de hele kamer, dus hij wordt naar de kast toe vergroot. */
function KastFoto({ src }: { src: string }) {
  return (
    <span className="foto-laadt block w-full h-full">
      <img
        src={optimizedSrc(src, 256)}
        alt=""
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover"
        style={{ transform: 'scale(1.55)', transformOrigin: '50% 78%' }}
      />
    </span>
  );
}

/** Een getekende handgreep, zwart of zilver. */
function GreepTekening({ zilver }: { zilver: boolean }) {
  const kleur = zilver ? 'linear-gradient(180deg, #f4f5f6 0%, #c3c7cc 55%, #9da2a8 100%)' : 'linear-gradient(180deg, #4b5563 0%, #111827 60%)';
  return (
    <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span className="relative block w-10 h-[7px] rounded-full -rotate-[18deg] shadow-sm" style={{ background: kleur }}>
        <span className="absolute -bottom-[5px] left-1.5 w-[5px] h-[6px] rounded-b-sm" style={{ background: kleur }} />
        <span className="absolute -bottom-[5px] right-1.5 w-[5px] h-[6px] rounded-b-sm" style={{ background: kleur }} />
      </span>
    </span>
  );
}

// ------------------------------------------------------------
// Uitklappers en materialen
// ------------------------------------------------------------

function Uitklapper({ icoon: Icoon, titel, children }: { icoon: Icoon; titel: string; children: ReactNode }) {
  return (
    <details className="group border-b border-gray-100 last:border-b-0">
      <summary className="flex items-center gap-3.5 px-5 py-4 cursor-pointer list-none select-none [&::-webkit-details-marker]:hidden">
        <Icoon className="w-[18px] h-[18px] flex-shrink-0 text-gray-900" strokeWidth={2.2} />
        <span className="flex-1 text-[13px] font-bold uppercase tracking-[0.12em] text-gray-900">{titel}</span>
        <ChevronDown className="w-4 h-4 flex-shrink-0 text-gray-900 group-open:rotate-180" />
      </summary>
      <div className="pl-[3.375rem] pr-5 pb-5 text-sm text-gray-900 leading-relaxed space-y-2">{children}</div>
    </details>
  );
}

function Materialen() {
  const { ref, actief, naar, bijSchuiven } = useBaan(KAST_MATERIALEN.length);
  return (
    <div className="mt-5 bg-white rounded-2xl p-5">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-lg font-bold text-gray-900">Materialen &amp; <span className="playfair-italic">constructie</span></h2>
        <div className="flex gap-2 flex-shrink-0">
          <button type="button" onClick={() => naar(actief - 1)} aria-label="Vorige" className="w-9 h-9 rounded-full flex items-center justify-center text-gray-900 hover:opacity-80 transition-opacity" style={{ backgroundColor: SALIE_LICHT }}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => naar(actief + 1)} aria-label="Volgende" className="w-9 h-9 rounded-full flex items-center justify-center text-gray-900 hover:opacity-80 transition-opacity" style={{ backgroundColor: SALIE }}>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div ref={ref} onScroll={bijSchuiven} className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide rounded-xl">
        {KAST_MATERIALEN.map(materiaal => {
          const Icoon = ICOON_MATERIAAL[materiaal.sleutel];
          return (
            <div key={materiaal.sleutel} className="min-w-full snap-center p-5 flex items-start gap-4" style={{ backgroundColor: SALIE }}>
              <span className="w-11 h-11 rounded-xl bg-white flex items-center justify-center flex-shrink-0">
                <Icoon className="w-5 h-5 text-gray-900" strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 leading-tight">{materiaal.titel}</h3>
                <p className="text-xs font-medium text-gray-900 mt-0.5">{materiaal.materiaal}</p>
                <p className="text-sm text-gray-900 leading-relaxed mt-2">{materiaal.tekst}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-1.5 mt-3" aria-hidden="true">
        {KAST_MATERIALEN.map((materiaal, index) => (
          <span key={materiaal.sleutel} className="h-1 flex-1 rounded-full transition-colors" style={{ backgroundColor: index === actief ? DONKER : '#e5e7eb' }} />
        ))}
      </div>
    </div>
  );
}
