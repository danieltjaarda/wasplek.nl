/**
 * Centrale verzend-/transportkosten logica voor cart, checkout en Mollie/Stripe.
 * Eén plek = geen drift tussen client-UI en server-side bedrag.
 */

export const DESK_TRANSPORT_FEE = 29;
export const STANDARD_SHIPPING_FEE = 5.99;
export const FREE_SHIPPING_THRESHOLD = 50;

type DeskMeta = {
  name?: string | null;
  handle?: string | null;
  productType?: string | null;
  category?: string | null;
  isDeskOne?: boolean;
};

/**
 * Detecteert of een product een bureau is (DeskOne, DeskPro of generiek zit-sta).
 * Sluit expliciet accessoires + bureaustoel uit. Zelfde logica als Google-feed
 * `isDeskProduct` (custom_label_0=bureau), zodat segmentatie en verzendkosten
 * op exact dezelfde productenset slaan.
 */
export function isDeskByMeta(meta: DeskMeta): boolean {
  const name = (meta.name || '').toLowerCase();
  const handle = (meta.handle || '').toLowerCase();
  const productType = (meta.productType || '').toLowerCase();
  const category = (meta.category || '').toLowerCase();

  const haystack = `${name} ${handle} ${productType} ${category}`;

  // Eerst uitsluiten: stoelen + accessoires die toevallig "bureau" of "desk" bevatten
  if (/bureaustoel|bureau-stoel|bureau\s+stoel|deskchair|desk-chair/.test(haystack)) return false;
  if (/bureaulamp|bureau-lamp|desklamp|desk-lamp/.test(haystack)) return false;
  if (/bureauorganizer|bureau-organizer|desk-organizer|deskorganizer/.test(haystack)) return false;
  if (/bureaumat|bureau-mat|deskmat|desk-mat|muismat/.test(haystack)) return false;

  // Expliciet: bekende bureaulijnen uit de vorige winkel
  if (meta.isDeskOne) return true;
  if (/deskone|desk-one|deskpro|desk-pro/.test(haystack)) return true;

  // Generieke match
  if (/\bbureau\b|\bdesk\b|zit\s*-?\s*sta|zitsta|sit\s*-?\s*stand|standing\s*desk/.test(haystack)) {
    return true;
  }

  return false;
}

type FrontendCartItem = {
  product: {
    name?: string;
    handle?: string;
    category?: string;
    isDeskOne?: boolean;
  };
};

type ApiCartItem = {
  productName?: string;
  handle?: string;
};

type AnyCartItem = FrontendCartItem | ApiCartItem;

function itemToMeta(item: AnyCartItem): DeskMeta {
  if ('product' in item && item.product) {
    return {
      name: item.product.name,
      handle: item.product.handle,
      category: item.product.category,
      isDeskOne: item.product.isDeskOne,
    };
  }
  return {
    name: (item as ApiCartItem).productName,
    handle: (item as ApiCartItem).handle,
  };
}

export function cartHasDesk(items: AnyCartItem[] | undefined | null): boolean {
  if (!items || items.length === 0) return false;
  return items.some(item => isDeskByMeta(itemToMeta(item)));
}

/**
 * Bereken verzend-/transportkosten voor een cart.
 * - Bevat de cart minimaal 1 bureau → €29 transportkosten (Rhenus).
 * - Anders: standaard tarief (€5,99) of gratis boven €50.
 */
export function calculateShipping(items: AnyCartItem[] | undefined | null, subtotal: number): number {
  if (cartHasDesk(items)) return DESK_TRANSPORT_FEE;
  return subtotal > FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}
