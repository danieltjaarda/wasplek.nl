import type { StoredProduct, StoredProductVariant } from './productStore';

// ============================================================
// Voorraad
// ------------------------------------------------------------
// De bureaus worden verkocht uit een getelde restvoorraad van losse
// onderdelen: onderstellen en tafelbladen. Een bureau is leverbaar zolang
// er van allebei nog minstens één ligt. De site telt zelf af: elke
// bevestigde bestelling na het telmoment gaat van de voorraad af (zie
// stockLedger.ts), en komt er weer bij als de bestelling vervalt.
//
// Nieuwe telling? Pas hieronder `countedAt` en de aantallen aan. Met een
// nieuw telmoment begint het aftellen vanzelf opnieuw.
// ============================================================

/** Noodschakelaar: zet op `true` om alles in één keer op uitverkocht te zetten. */
export const ALL_PRODUCTS_OUT_OF_STOCK = false;

export const STOCK_COUNT = {
  /** Moment van de telling. Bestellingen vanaf dit moment gaan van de voorraad af. */
  countedAt: '2026-11-10T12:00:00Z',

  /** DeskPro-onderstellen per kleur. Kleuren die hier niet staan zijn op. */
  frames: {
    zwart: 12,
  } as Record<string, number>,

  /** DeskPro-tafelbladen per kleur en maat. Wat hier niet staat is op. */
  tops: {
    'walnoot 140x70': 1,
    'eiken 160x80': 2,
    'wit 140x70': 9,
    'wit 120x60': 4,
    'zwart 120x60': 1,
  } as Record<string, number>,
};

// ------------------------------------------------------------
// Welke producten vallen waaronder
// ------------------------------------------------------------

type ProductMeta = { handle?: string | null; name?: string | null; isDeskOne?: boolean };

function haystack(meta: ProductMeta): string {
  return `${meta.handle || ''} ${meta.name || ''}`.toLowerCase();
}

/** Het bureau waarvan de onderdelen geteld zijn (DeskPro). */
export function isTrackedDesk(meta: ProductMeta): boolean {
  return /deskpro|desk-pro/.test(haystack(meta));
}

/** Producten die helemaal op zijn: DeskOne en de monitorarmen. */
export function isSoldOutProduct(meta: ProductMeta): boolean {
  if (isTrackedDesk(meta)) return false;
  if (meta.isDeskOne) return true;
  return /deskone|desk-one|monitorarm|monitor-arm/.test(haystack(meta));
}

// ------------------------------------------------------------
// Variant → onderdelen
// ------------------------------------------------------------

type OptionValue = { name?: string; value?: string };

export interface DeskParts {
  frame: string; // 'zwart'
  top: string;   // 'wit'
  size: string;  // '140x70'
}

const COLOR_ALIASES: Record<string, string> = {
  black: 'zwart',
  white: 'wit',
  gray: 'grijs',
  grey: 'grijs',
  oak: 'eiken',
  walnut: 'walnoot',
};

export function normalizeColor(value?: string | null): string {
  const color = (value || '').trim().toLowerCase();
  return COLOR_ALIASES[color] || color;
}

/** "140x70 cm" → "140x70". Geeft een lege tekst als er geen maat in staat. */
export function normalizeSize(value?: string | null): string {
  const match = (value || '').match(/(\d{2,3})\s*[x×]\s*(\d{2,3})/i);
  return match ? `${match[1]}x${match[2]}` : '';
}

function isSizeName(name: string): boolean {
  return name.includes('grootte') || name.includes('size') || name.includes('maat');
}

/**
 * Leest onderstelkleur, bladkleur en maat uit de gekozen opties. De bladkleur
 * heet in de productgegevens "Leg color" of "Tafelblad kleur"; alles wat geen
 * onderstel en geen maat is, telt daarom als blad. Zonder opties valt het
 * terug op de variantnaam ("Zwart / Wit / 140x70 cm").
 */
export function deskParts(options?: OptionValue[] | null, title?: string | null): DeskParts | null {
  let frame = '';
  let top = '';
  let size = '';

  for (const option of options || []) {
    const name = (option.name || '').toLowerCase();
    if (isSizeName(name)) size = normalizeSize(option.value);
    else if (name.includes('frame') || name.includes('onderstel')) frame = normalizeColor(option.value);
    else top = normalizeColor(option.value);
  }

  if (!frame || !top || !size) {
    const pieces = (title || '').split('/').map(piece => piece.trim());
    if (pieces.length === 3) {
      frame = frame || normalizeColor(pieces[0]);
      top = top || normalizeColor(pieces[1]);
      size = size || normalizeSize(pieces[2]);
    }
  }

  return frame && top && size ? { frame, top, size } : null;
}

export function topKey(parts: DeskParts): string {
  return `${parts.top} ${parts.size}`;
}

// ------------------------------------------------------------
// Verbruik en wat er nog ligt
// ------------------------------------------------------------

export interface StockUsage {
  frames: Record<string, number>;
  tops: Record<string, number>;
}

export function emptyUsage(): StockUsage {
  return { frames: {}, tops: {} };
}

export function isEmptyUsage(usage: StockUsage): boolean {
  return Object.keys(usage.frames).length === 0 && Object.keys(usage.tops).length === 0;
}

export function addUsage(total: StockUsage, extra?: Partial<StockUsage> | null): StockUsage {
  for (const [color, count] of Object.entries(extra?.frames || {})) {
    total.frames[color] = (total.frames[color] || 0) + (Number(count) || 0);
  }
  for (const [key, count] of Object.entries(extra?.tops || {})) {
    total.tops[key] = (total.tops[key] || 0) + (Number(count) || 0);
  }
  return total;
}

export interface StockLine {
  handle?: string | null;
  productName?: string | null;
  variantTitle?: string | null;
  selectedOptions?: OptionValue[] | null;
  quantity?: number;
}

function lineQuantity(line: StockLine): number {
  const quantity = Number(line.quantity);
  return Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;
}

/** Onderdelen die een winkelwagen of bestelling uit de voorraad haalt. */
export function usageOfLines(lines: StockLine[] | null | undefined): StockUsage {
  const usage = emptyUsage();
  for (const line of lines || []) {
    if (!isTrackedDesk({ handle: line.handle, name: line.productName })) continue;
    const parts = deskParts(line.selectedOptions, line.variantTitle);
    if (!parts) continue;
    const quantity = lineQuantity(line);
    addUsage(usage, { frames: { [parts.frame]: quantity }, tops: { [topKey(parts)]: quantity } });
  }
  return usage;
}

/** Wat er nog ligt: de telling min het verbruik, nooit onder nul. */
export function stockLeft(used: StockUsage): StockUsage {
  const left = emptyUsage();
  for (const [color, count] of Object.entries(STOCK_COUNT.frames)) {
    left.frames[color] = Math.max(0, count - (used.frames[color] || 0));
  }
  for (const [key, count] of Object.entries(STOCK_COUNT.tops)) {
    left.tops[key] = Math.max(0, count - (used.tops[key] || 0));
  }
  return left;
}

/** Hoeveel bureaus er in deze uitvoering nog te maken zijn. */
export function quantityLeft(parts: DeskParts | null, left: StockUsage): number {
  if (!parts) return 0;
  return Math.min(left.frames[parts.frame] || 0, left.tops[topKey(parts)] || 0);
}

// ------------------------------------------------------------
// Toepassen op de productgegevens
// ------------------------------------------------------------

function soldOut(variant: StoredProductVariant): StoredProductVariant {
  return { ...variant, available: false, quantityAvailable: 0 };
}

/**
 * Zet per variant of die leverbaar is en hoeveel er nog zijn. Wordt toegepast
 * bij het uitlezen van producten, en werkt dus overal door: productpagina,
 * overzichten, checkout en de Google- en Facebook-feed.
 */
export function applyStock(product: StoredProduct, left: StockUsage): StoredProduct {
  if (!product || !Array.isArray(product.variants)) return product;

  if (ALL_PRODUCTS_OUT_OF_STOCK || isSoldOutProduct(product)) {
    return { ...product, variants: product.variants.map(soldOut) };
  }

  if (isTrackedDesk(product)) {
    return {
      ...product,
      variants: product.variants.map(variant => {
        const quantity = quantityLeft(deskParts(variant.selectedOptions, variant.title), left);
        return { ...variant, available: quantity > 0, quantityAvailable: quantity };
      }),
    };
  }

  return product;
}

export function hasStock(product: { variants?: Array<{ available?: boolean }> | null }): boolean {
  return (product.variants || []).some(variant => variant.available !== false);
}

/**
 * Haalt extra's ("voeg toe") weg die zelf niet meer leverbaar zijn, zodat ze
 * niet bij een ander product in de winkelwagen belanden.
 */
export function withoutSoldOutAddOns(product: StoredProduct, all: StoredProduct[]): StoredProduct {
  if (!product.addOns || product.addOns.length === 0) return product;

  const addOns = product.addOns.filter(addOn => {
    if (ALL_PRODUCTS_OUT_OF_STOCK || isSoldOutProduct({ handle: addOn.handle, name: addOn.name })) return false;
    const target = all.find(
      candidate =>
        candidate.id === addOn.id ||
        candidate.shopifyId === addOn.id ||
        (!!addOn.handle && candidate.handle === addOn.handle)
    );
    return target ? hasStock(target) : true;
  });

  if (addOns.length === product.addOns.length) return product;
  return { ...product, addOns: addOns.length > 0 ? addOns : undefined };
}
