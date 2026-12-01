import { getAllProducts, StoredProduct, StoredProductVariant } from './productStore';
import { hasStock, isTrackedDesk, usageOfLines } from './stock';
import { getStockLeft } from './stockLedger';

// ============================================================
// Voorraadcontrole bij het afrekenen
// ------------------------------------------------------------
// De winkelwagen staat in de browser en kan dus oud zijn: iets dat er
// gisteren in is gelegd kan vandaag op zijn. Daarom wordt elke bestelling
// vlak voor het betalen nog één keer tegen de voorraad gelegd.
// ============================================================

export interface CartLine {
  productId?: string;
  productName?: string;
  handle?: string;
  variantId?: string;
  variantTitle?: string;
  selectedOptions?: Array<{ name: string; value: string }>;
  quantity?: number;
}

function findProduct(line: CartLine, products: StoredProduct[]): StoredProduct | undefined {
  const ids = [line.productId, line.variantId].filter(Boolean) as string[];
  const name = (line.productName || '').trim().toLowerCase();
  return (
    (line.handle ? products.find(p => p.handle === line.handle) : undefined) ||
    products.find(p => ids.includes(p.id) || (!!p.shopifyId && ids.includes(p.shopifyId))) ||
    products.find(p => (p.variants || []).some(v => ids.includes(v.id))) ||
    (name ? products.find(p => (p.name || '').trim().toLowerCase() === name) : undefined)
  );
}

// Welke uitvoering bedoelt deze regel? De volgorde is belangrijk:
//  1. de gekozen opties (kleur, maat): die heeft de klant zelf aangeklikt;
//  2. `productId`: de winkelwagen gebruikt het id van de gekozen variant als id van de regel;
//  3. `variantId`: alleen als laatste redmiddel. De winkel vult dit veld met de
//     EERSTE variant van het product, niet met de gekozen. Wie daarop afgaat,
//     keurt een leverbaar bureau af omdat de eerste variant toevallig op is.
function findVariant(line: CartLine, product: StoredProduct): StoredProductVariant | undefined {
  const variants = product.variants || [];

  const chosen = (line.selectedOptions || []).filter(option => option.name !== 'Title');
  if (chosen.length > 0) {
    const byOptions = variants.find(
      v =>
        (v.selectedOptions || []).length > 0 &&
        (v.selectedOptions || []).every(option =>
          chosen.some(c => c.name === option.name && c.value === option.value)
        )
    );
    if (byOptions) return byOptions;
  }

  if (line.productId) {
    const byLineId = variants.find(v => v.id === line.productId);
    if (byLineId) return byLineId;
  }

  if (variants.length === 1) return variants[0];

  // Geen opties en geen variant als regel-id: dan pas het losse variantId-veld.
  if (chosen.length === 0 && line.variantId) {
    return variants.find(v => v.id === line.variantId);
  }

  return undefined;
}

function describe(line: CartLine): string {
  const name = line.productName || 'Dit product';
  return line.variantTitle ? `${name} (${line.variantTitle})` : name;
}

export interface CartStockResult<T> {
  /** Melding voor de klant als er iets niet meer kan, anders `null`. */
  problem: string | null;
  /**
   * Dezelfde regels, aangevuld met de uitvoering waar die ontbrak. Een bureau
   * dat als extra is toegevoegd heeft alleen een variant-id; zonder kleur en
   * maat zou de bestelling niet van de voorraad af gaan.
   */
  lines: T[];
}

/** Controleert of alles in de winkelwagen nog leverbaar is. */
export async function checkCartStock<T extends CartLine>(input: T[]): Promise<CartStockResult<T>> {
  const [products, left] = await Promise.all([getAllProducts(), getStockLeft()]);
  const lines: T[] = [];
  const fail = (problem: string): CartStockResult<T> => ({ problem, lines: input });

  for (const original of input) {
    let line = original;
    const product = findProduct(line, products);
    if (!product) { // onbekend product: niet te controleren, dus niet blokkeren
      lines.push(line);
      continue;
    }

    if (!hasStock(product)) {
      return fail(`${product.name} is helaas uitverkocht. Haal het uit je winkelwagen om verder te gaan.`);
    }

    const variant = findVariant(line, product);
    if (variant && (!line.selectedOptions || line.selectedOptions.length === 0) && (variant.selectedOptions || []).length > 0) {
      line = {
        ...line,
        selectedOptions: variant.selectedOptions,
        variantTitle: line.variantTitle || (variant.title !== 'Default Title' ? variant.title : undefined),
      };
    }
    if (variant && variant.available === false) {
      return fail(`${describe(line)} is helaas niet meer op voorraad. Kies een andere uitvoering.`);
    }
    if (!variant && isTrackedDesk(product)) {
      return fail(`We konden de uitvoering van ${describe(line)} niet controleren. Leg het bureau opnieuw in je winkelwagen.`);
    }
    lines.push(line);
  }

  // Aantallen: alle bureaus in de winkelwagen samen mogen niet meer onderdelen
  // vragen dan er nog liggen.
  const wanted = usageOfLines(lines);
  for (const [key, count] of Object.entries(wanted.tops)) {
    const available = left.tops[key] ?? 0;
    if (count > available) {
      const [color, size] = key.split(' ');
      return fail(
        available > 0
          ? `Van het bureau met blad ${color} ${size} cm ${available === 1 ? 'is er nog maar 1' : `zijn er nog maar ${available}`} op voorraad. Pas het aantal aan.`
          : `Het bureau met blad ${color} ${size} cm is helaas niet meer op voorraad.`
      );
    }
  }
  for (const [color, count] of Object.entries(wanted.frames)) {
    const available = left.frames[color] ?? 0;
    if (count > available) {
      return fail(
        available > 0
          ? `Er ${available === 1 ? 'is nog maar 1 bureau' : `zijn nog maar ${available} bureaus`} met een ${color} onderstel op voorraad. Pas het aantal aan.`
          : `Bureaus met een ${color} onderstel zijn helaas niet meer op voorraad.`
      );
    }
  }

  return { problem: null, lines };
}
