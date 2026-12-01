// ============================================================
// Variantkeuze op de productpagina
// ------------------------------------------------------------
// Van een bureau is maar een deel van de uitvoeringen leverbaar. Deze
// helpers zorgen dat de bezoeker op een leverbare uitvoering begint en daar
// bij het wisselen van een optie ook weer op uitkomt.
// ============================================================

type OptionValue = { name: string; value: string };

interface VariantLike {
  id: string;
  available?: boolean;
  availableForSale?: boolean;
  quantityAvailable?: number;
  selectedOptions?: OptionValue[];
}

interface ProductLike {
  variants?: VariantLike[];
}

export type Selection = Record<string, string>;

/** Zonder getelde voorraad is er geen bovengrens bekend. */
const NO_LIMIT = 99;

export function isVariantAvailable(variant?: VariantLike | null): boolean {
  return !!variant && variant.available !== false && variant.availableForSale !== false;
}

export function productHasStock(product?: ProductLike | null): boolean {
  return (product?.variants || []).some(isVariantAvailable);
}

/** Hoeveel stuks er van deze variant besteld kunnen worden. */
export function maxQuantity(variant?: VariantLike | null): number {
  if (!variant || typeof variant.quantityAvailable !== 'number') return NO_LIMIT;
  return Math.max(0, variant.quantityAvailable);
}

export function findVariant(product: ProductLike | null | undefined, selection: Selection): VariantLike | undefined {
  return (product?.variants || []).find(
    variant =>
      (variant.selectedOptions || []).length > 0 &&
      (variant.selectedOptions || []).every(option => selection[option.name] === option.value)
  );
}

function selectionOf(variant: VariantLike): Selection {
  const selection: Selection = {};
  for (const option of variant.selectedOptions || []) selection[option.name] = option.value;
  return selection;
}

/** De leverbare variant waar het meeste van ligt; de eerste bij gelijke stand. */
export function bestAvailableVariant<V extends VariantLike>(product?: { variants?: V[] } | null): V | undefined {
  let best: V | undefined;
  for (const variant of product?.variants || []) {
    if (!isVariantAvailable(variant)) continue;
    if (!best || maxQuantity(variant) > maxQuantity(best)) best = variant;
  }
  return best;
}

/**
 * De bezoeker kiest één optie. Is de combinatie die daardoor ontstaat niet
 * leverbaar, dan springen de andere opties mee naar de leverbare variant die
 * het meest op de vorige keuze lijkt. Is er met deze optie niets leverbaar,
 * dan blijft de keuze staan zoals hij is aangeklikt.
 */
export function selectOption(
  product: ProductLike | null | undefined,
  current: Selection,
  name: string,
  value: string
): Selection {
  const wanted: Selection = { ...current, [name]: value };
  if (isVariantAvailable(findVariant(product, wanted))) return wanted;

  let best: VariantLike | undefined;
  let bestScore = -1;
  for (const variant of product?.variants || []) {
    if (!isVariantAvailable(variant)) continue;
    const options = variant.selectedOptions || [];
    if (!options.some(option => option.name === name && option.value === value)) continue;
    const score = options.filter(option => current[option.name] === option.value).length;
    if (score > bestScore || (score === bestScore && best && maxQuantity(variant) > maxQuantity(best))) {
      best = variant;
      bestScore = score;
    }
  }

  return best ? { ...wanted, ...selectionOf(best) } : wanted;
}
