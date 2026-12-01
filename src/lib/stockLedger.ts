import { kvHSet, kvHDel, kvHGetAll } from './redis';
import {
  STOCK_COUNT,
  StockUsage,
  addUsage,
  emptyUsage,
  isEmptyUsage,
  stockLeft,
  usageOfLines,
} from './stock';
import type { Order } from './orderStore';

// ============================================================
// Voorraadboek: welke bestelling haalt wat uit de voorraad
// ------------------------------------------------------------
// Eén hash per telling, met per bevestigde bestelling een veld waarin staat
// welke onderdelen die verbruikt. Zo kost het uitlezen van de voorraad één
// verzoek, in plaats van alle bestellingen langs te lopen.
//
// Een bestelling telt mee zolang hij bevestigd is (betaald, aanbetaald of
// betalen bij levering). Vervalt hij of wordt hij verwijderd, dan verdwijnt
// het veld en ligt het onderdeel weer op voorraad.
// ============================================================

const CONFIRMED: Order['status'][] = ['paid', 'deposit_paid', 'on_delivery'];

function ledgerKey(): string {
  return `stock:usage:${STOCK_COUNT.countedAt}`;
}

/** Wat deze bestelling uit de voorraad haalt; `null` als hij niet meetelt. */
export function usageOfOrder(order: Order): StockUsage | null {
  if (!CONFIRMED.includes(order.status)) return null;
  // Bestellingen van vóór de telling zaten al niet meer in de getelde voorraad.
  if (new Date(order.createdAt).getTime() < new Date(STOCK_COUNT.countedAt).getTime()) return null;
  const usage = usageOfLines(order.lineItems);
  return isEmptyUsage(usage) ? null : usage;
}

/**
 * Werkt het voorraadboek bij voor één bestelling. Mag altijd opnieuw worden
 * aangeroepen: het resultaat hangt alleen af van de huidige staat van de order.
 * Een fout hier mag een betaling nooit laten mislukken, dus die wordt gelogd.
 * Geeft terug of de voorraad erdoor veranderde.
 */
export async function syncOrderStock(order: Order): Promise<boolean> {
  try {
    const usage = usageOfOrder(order);
    if (usage) {
      await kvHSet(ledgerKey(), order.id, usage);
      console.log(`📦 Voorraad: ${order.id} haalt ${JSON.stringify(usage)} uit de voorraad`);
      return true;
    }
    return await kvHDel(ledgerKey(), order.id);
  } catch (error) {
    console.error(`❌ Voorraad bijwerken mislukt voor ${order.id}:`, error);
    return false;
  }
}

/** Geeft de voorraad van een bestelling vrij; meldt of er iets veranderde. */
export async function removeOrderStock(orderId: string): Promise<boolean> {
  try {
    return await kvHDel(ledgerKey(), orderId);
  } catch (error) {
    console.error(`❌ Voorraad vrijgeven mislukt voor ${orderId}:`, error);
    return false;
  }
}

/** Alles wat sinds de telling verkocht is. */
export async function getStockUsed(): Promise<StockUsage> {
  const perOrder = await kvHGetAll<StockUsage>(ledgerKey());
  const used = emptyUsage();
  for (const usage of Object.values(perOrder)) addUsage(used, usage);
  return used;
}

/**
 * Wat er nu nog ligt. Lukt het uitlezen niet, dan gaat de winkel uit van de
 * telling zelf: liever een keer te veel tonen dan de hele winkel plat.
 */
export async function getStockLeft(): Promise<StockUsage> {
  try {
    return stockLeft(await getStockUsed());
  } catch (error) {
    console.error('❌ Voorraad uitlezen mislukt, de telling wordt gebruikt:', error);
    return stockLeft(emptyUsage());
  }
}

/**
 * Legt het voorraadboek naast alle bestellingen en herstelt verschillen.
 * Het adminpaneel doet dit bij het openen van de bestellingen, zodat een
 * gemiste bijwerking vanzelf wordt rechtgezet.
 */
export async function reconcileStock(orders: Order[]): Promise<boolean> {
  let changed = false;
  try {
    const current = await kvHGetAll<StockUsage>(ledgerKey());
    const expected = new Map<string, StockUsage>();
    for (const order of orders) {
      const usage = usageOfOrder(order);
      if (usage) expected.set(order.id, usage);
    }

    for (const [orderId, usage] of expected) {
      if (JSON.stringify(current[orderId]) !== JSON.stringify(usage)) {
        await kvHSet(ledgerKey(), orderId, usage);
        changed = true;
        console.log(`📦 Voorraad hersteld: ${orderId} toegevoegd`);
      }
    }
    for (const orderId of Object.keys(current)) {
      if (!expected.has(orderId)) {
        await kvHDel(ledgerKey(), orderId);
        changed = true;
        console.log(`📦 Voorraad hersteld: ${orderId} vrijgegeven`);
      }
    }
  } catch (error) {
    console.error('❌ Voorraad controleren mislukt:', error);
  }
  return changed;
}
