/**
 * Betaalmoment: wanneer betaalt de klant?
 *
 *  - full         alles online bij het bestellen
 *  - deposit      aanbetaling online, het restbedrag bij levering
 *  - on_delivery  niets online, het hele bedrag bij levering
 *
 * Eén plek voor het percentage en de rekensom, zodat de checkout-pagina en
 * de server altijd hetzelfde bedrag tonen en afrekenen.
 */

export type PaymentPlan = 'full' | 'deposit' | 'on_delivery';

/** Percentage van het totaal dat de klant bij een aanbetaling online betaalt. */
export const DEPOSIT_PERCENTAGE = 30;

/** Onder dit bedrag heeft een aanbetaling geen zin (en weigert de betaalprovider het). */
export const MIN_DEPOSIT_AMOUNT = 1;

export function isPaymentPlan(value: unknown): value is PaymentPlan {
  return value === 'full' || value === 'deposit' || value === 'on_delivery';
}

/** Rondt af op hele centen. */
function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Verdeelt het totaal over "nu betalen" en "bij levering betalen".
 * De twee delen tellen altijd exact op tot het totaal.
 */
export function splitPayment(total: number, plan: PaymentPlan): { dueNow: number; dueOnDelivery: number } {
  const totalCents = toCents(total);
  if (plan === 'on_delivery') {
    return { dueNow: 0, dueOnDelivery: totalCents / 100 };
  }
  if (plan === 'deposit') {
    const depositCents = Math.round((totalCents * DEPOSIT_PERCENTAGE) / 100);
    return { dueNow: depositCents / 100, dueOnDelivery: (totalCents - depositCents) / 100 };
  }
  return { dueNow: totalCents / 100, dueOnDelivery: 0 };
}

/** Klarna (via Mollie, net als alle andere methodes); kan bij volledig betalen én bij een aanbetaling. */
export function isKlarnaMethod(method?: string): boolean {
  return method === 'klarna' || method === 'klarna_pay_in_3' || method === 'klarnasliceit' || method === 'klarnapaylater';
}
