import { NextRequest, NextResponse } from 'next/server';
import { getMollieClient, getMollieMode } from '@/lib/mollie';
import { createOrder, generateOrderId, Order, OrderLineItem, OrderShipping } from '@/lib/orderStore';
import { getDiscountCode, validateDiscountCode, calculateDiscount, incrementDiscountUsage } from '@/lib/discountStore';
import { calculateShipping, cartHasDesk } from '@/lib/shipping';
import { checkCartStock } from '@/lib/cartStock';
import {
  DEPOSIT_PERCENTAGE,
  MIN_DEPOSIT_AMOUNT,
  PaymentPlan,
  isKlarnaMethod,
  isPaymentPlan,
  splitPayment,
} from '@/lib/paymentPlans';

// ============================================================
// Checkout
// ------------------------------------------------------------
// Betaalmoment (paymentPlan):
//   full         alles online          -> Mollie
//   deposit      aanbetaling online    -> Mollie, restbedrag bij levering
//   on_delivery  niets online          -> order direct bevestigd
// Alle online betalingen lopen via Mollie (sinds 2026-11-11; daarvoor Stripe,
// behalve Klarna). Oude Stripe-orders worden nog afgehandeld door
// /api/webhooks/stripe en /api/orders/[id].
// ============================================================

// Onze methode-ID's (uit de checkout) naar Mollie-methodes.
// Onbekend of leeg: geen methode meegeven, dan laat Mollie de klant zelf kiezen.
// Docs: https://docs.mollie.com/reference/payment-methods
function mapMethodToMollie(method?: string): string | undefined {
  if (!method) return undefined;
  if (isKlarnaMethod(method)) return 'klarna';
  const map: Record<string, string> = {
    ideal: 'ideal',
    card: 'creditcard',
    creditcard: 'creditcard',
    bancontact: 'bancontact',
    apple_pay: 'applepay',
    applepay: 'applepay',
    paypal: 'paypal',
    in3: 'in3',
    kbc: 'kbc',
  };
  return map[method];
}

// Map Dutch/English country names to ISO 3166-1 alpha-2 codes (Stripe en Mollie vereisen alpha-2).
function toCountryCode(country?: string): string {
  if (!country) return 'NL';
  const c = country.trim().toLowerCase();
  if (c.length === 2) return c.toUpperCase();
  const map: Record<string, string> = {
    nederland: 'NL', netherlands: 'NL', holland: 'NL',
    belgië: 'BE', belgie: 'BE', belgium: 'BE',
    duitsland: 'DE', germany: 'DE', deutschland: 'DE',
    frankrijk: 'FR', france: 'FR',
    luxemburg: 'LU', luxembourg: 'LU',
    oostenrijk: 'AT', austria: 'AT',
    spanje: 'ES', spain: 'ES',
    italië: 'IT', italie: 'IT', italy: 'IT',
    denemarken: 'DK', denmark: 'DK',
    zweden: 'SE', sweden: 'SE',
    noorwegen: 'NO', norway: 'NO',
    finland: 'FI',
    polen: 'PL', poland: 'PL',
  };
  return map[c] || 'NL';
}

const euro = (amount: number) => `€${amount.toFixed(2).replace('.', ',')}`;

// Variant-info per line item zodat de merchant in het dashboard van de
// betaalprovider het geconfigureerde product ziet (maat, tafelblad/onderstel kleur).
function variantLabel(li: OrderLineItem): string | undefined {
  const optionParts = (li.selectedOptions || [])
    .filter(o => o?.name && o?.value)
    .map(o => `${o.name}: ${o.value}`);
  if (optionParts.length > 0) return optionParts.join(', ');
  return li.variantTitle || undefined;
}

function lineItemName(li: OrderLineItem): string {
  const label = variantLabel(li);
  return label ? `${li.productName} (${label})` : li.productName;
}

interface CheckoutContext {
  orderId: string;
  lineItems: OrderLineItem[];
  shippingInfo: OrderShipping;
  method?: string;
  subtotal: number;
  shipping: number;
  discountAmount: number;
  discountCode?: string;
  total: number;
  dueNow: number;
  dueOnDelivery: number;
  hasDesk: boolean;
  /** Basis-URL voor redirects (mag doorverwijzen, de browser volgt dat). */
  publicBaseUrl: string;
  /** Basis-URL voor webhooks: het domein waarop dit verzoek binnenkwam, dus zonder doorverwijzing. */
  requestBaseUrl: string;
  isLocal: boolean;
  /** Taal van de betaalpagina van Mollie. */
  locale: string;
}

// Betaalproviders tonen product-afbeeldingen alleen via publiek bereikbare https-URL's.
function toImageUrl(ctx: CheckoutContext, u?: string): string | undefined {
  if (!u) return undefined;
  const abs = u.startsWith('http://') || u.startsWith('https://')
    ? u
    : `${ctx.publicBaseUrl}${u.startsWith('/') ? '' : '/'}${u}`;
  return abs.startsWith('https://') ? abs : undefined;
}

// ------------------------------------------------------------
// Mollie: alle online betalingen (volledig bedrag of aanbetaling)
// ------------------------------------------------------------
// Payments API met orderregels (`lines`): verplicht voor Klarna, bij de andere
// methodes toegestaan en handig in het Mollie-dashboard. De som van alle regels
// moet gelijk zijn aan het bedrag. Klarna vereist ook een volledig factuuradres.
// Docs: https://docs.mollie.com/reference/create-payment
class PaymentUnavailableError extends Error {}

const UNAVAILABLE_MESSAGE = 'Deze betaalmethode is op dit moment niet beschikbaar. Kies een andere betaalmethode.';

function describeMollieError(err: any): string {
  return [err?.title, err?.detail || err?.message || String(err), err?.field ? `(veld: ${err.field})` : '']
    .filter(Boolean)
    .join(' ');
}

async function createMolliePayment(
  ctx: CheckoutContext,
  plan: 'full' | 'deposit'
): Promise<{ id: string; url: string; method?: string }> {
  const { orderId, lineItems, shippingInfo } = ctx;
  const mollieMethod = mapMethodToMollie(ctx.method);
  const isKlarna = mollieMethod === 'klarna';
  const money = (cents: number) => ({ currency: 'EUR', value: (cents / 100).toFixed(2) });
  const summary = lineItems.map(li => `${li.quantity}× ${li.productName}`).join(', ');

  // Alles in centen rekenen, zodat de regels exact optellen tot het bedrag.
  // Bewust geen imageUrl: een afbeeldings-URL die Mollie ongeldig vindt
  // (bijv. met spaties) zou de hele betaling laten afketsen.
  let lines: Record<string, unknown>[] = lineItems.map(li => {
    const unitCents = Math.round(li.unitPrice * 100);
    return {
      type: 'physical',
      description: lineItemName(li).substring(0, 255),
      quantity: li.quantity,
      unitPrice: money(unitCents),
      totalAmount: money(unitCents * li.quantity),
    };
  });
  let totalCents = lineItems.reduce((sum, li) => sum + Math.round(li.unitPrice * 100) * li.quantity, 0);

  const shippingCents = Math.round(ctx.shipping * 100);
  if (plan === 'full' && shippingCents > 0) {
    lines.push({
      type: 'shipping_fee',
      description: ctx.hasDesk ? 'Bezorging (Rhenus)' : 'Verzending',
      quantity: 1,
      unitPrice: money(shippingCents),
      totalAmount: money(shippingCents),
    });
    totalCents += shippingCents;
  }

  const discountCents = Math.round(ctx.discountAmount * 100);
  if (plan === 'full' && discountCents > 0) {
    // Kortingsregels hebben bij Mollie een negatieve prijs.
    lines.push({
      type: 'discount',
      description: ctx.discountCode ? `Korting (${ctx.discountCode})` : 'Korting',
      quantity: 1,
      unitPrice: money(-discountCents),
      totalAmount: money(-discountCents),
    });
    totalCents -= discountCents;
  }

  // Aanbetaling: alleen het deel dat nu betaald wordt gaat naar Mollie, als
  // één regel met precies dat bedrag; de rest volgt bij levering.
  if (plan === 'deposit') {
    totalCents = Math.round(ctx.dueNow * 100);
    lines = [
      {
        type: 'physical',
        description: `Aanbetaling ${DEPOSIT_PERCENTAGE}% - ${summary}`.substring(0, 255),
        quantity: 1,
        unitPrice: money(totalCents),
        totalAmount: money(totalCents),
      },
    ];
  }

  // Adres alleen meesturen als het compleet is: Mollie weigert een half adres.
  // (Voor Klarna en voor betalen bij levering controleert de route dat al.)
  const hasFullAddress = !!(shippingInfo.address && shippingInfo.zipCode && shippingInfo.city);
  const address = hasFullAddress
    ? {
        givenName: shippingInfo.firstName,
        familyName: shippingInfo.lastName,
        email: shippingInfo.email,
        streetAndNumber: shippingInfo.address,
        postalCode: shippingInfo.zipCode,
        city: shippingInfo.city,
        country: toCountryCode(shippingInfo.country),
      }
    : undefined;

  const paymentParams: Record<string, unknown> = {
    amount: money(totalCents),
    description: `${plan === 'deposit' ? 'Aanbetaling bestelling' : 'Bestelling'} ${orderId} - ${summary}`.substring(0, 255),
    ...(mollieMethod ? { method: mollieMethod } : {}),
    locale: ctx.locale,
    redirectUrl: `${ctx.publicBaseUrl}/order-confirmation?order=${orderId}`,
    // Mollie kan localhost niet bereiken; lokaal wordt de status alleen bij terugkeer opgehaald.
    ...(ctx.isLocal ? {} : { webhookUrl: `${ctx.requestBaseUrl}/api/webhooks/mollie` }),
    lines,
    ...(address ? { billingAddress: address, shippingAddress: address } : {}),
    metadata: {
      orderId,
      customerEmail: shippingInfo.email,
      customerName: `${shippingInfo.firstName} ${shippingInfo.lastName}`,
      itemCount: lineItems.reduce((sum, li) => sum + li.quantity, 0),
      paymentPlan: plan,
      ...(plan === 'deposit' ? { amountDueOnDelivery: ctx.dueOnDelivery.toFixed(2) } : {}),
      ...(ctx.discountCode ? { discountCode: ctx.discountCode } : {}),
    },
  };

  // Op de echte site alleen met de live-sleutel: in testmodus zou een
  // proefbetaling een bestelling op "betaald" zetten zonder dat er geld binnenkomt.
  if (!ctx.isLocal && (await getMollieMode()) === 'test') {
    console.error(
      '❌ Betaling geweigerd: Mollie staat in TESTMODUS. Zet "Mollie Checkout Modus" in het adminpaneel op LIVE.'
    );
    throw new PaymentUnavailableError('Online betalen is op dit moment niet mogelijk. Kies betalen bij levering of probeer het later opnieuw.');
  }

  const mollie = await getMollieClient();
  let payment;
  try {
    // `lines` en de adresvelden zitten niet in alle typeversies van de client.
    payment = await mollie.payments.create(paymentParams as any);
  } catch (mollieErr: any) {
    console.error(`❌ Mollie weigert de betaling (${mollieMethod || 'geen methode'}):`, describeMollieError(mollieErr));
    // Klarna kan niet zonder methode (Mollie zou dan ook andere methodes tonen
    // terwijl de klant voor achteraf betalen koos). Bij de rest: nog één keer
    // zonder vaste methode, dan kiest de klant op de betaalpagina van Mollie.
    if (!mollieMethod || isKlarna) {
      throw new PaymentUnavailableError(isKlarna ? 'Klarna is op dit moment niet beschikbaar. Kies een andere betaalmethode.' : UNAVAILABLE_MESSAGE);
    }
    const { method: _omit, ...withoutMethod } = paymentParams;
    try {
      payment = await mollie.payments.create(withoutMethod as any);
      console.warn(`⚠️ Mollie-methode "${mollieMethod}" geweigerd; betaling ${payment.id} aangemaakt zonder vaste methode.`);
    } catch (retryErr: any) {
      console.error('❌ Mollie weigert ook de betaling zonder vaste methode:', describeMollieError(retryErr));
      throw new PaymentUnavailableError(UNAVAILABLE_MESSAGE);
    }
  }

  const checkoutUrl = payment.getCheckoutUrl();
  if (!checkoutUrl) {
    console.error('❌ Mollie payment created but no checkout URL returned', payment.id);
    throw new PaymentUnavailableError(UNAVAILABLE_MESSAGE);
  }

  return { id: payment.id, url: checkoutUrl, method: mollieMethod };
}

// ------------------------------------------------------------
// Route
// ------------------------------------------------------------
export async function POST(request: NextRequest) {
  // Op de server van Vercel blijft het geheugen van een functie niet bestaan. Zonder opslag
  // (KV_REST_API_URL/TOKEN of UPSTASH_REDIS_REST_URL/TOKEN) zou een bestelling dus verdwijnen.
  const heeftOpslag =
    !!(process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) && !!(process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN);
  if (process.env.VERCEL && !heeftOpslag) {
    console.error('Bestelling geweigerd: er is geen opslag ingesteld.');
    return NextResponse.json({ error: 'Bestellen is op dit moment nog niet mogelijk. Neem contact met ons op, dan helpen we je verder.' }, { status: 503 });
  }
  try {
    const body = await request.json();
    const { items, shippingInfo, method, discountId } = body as {
      items: {
        productId: string;
        productName: string;
        productImage: string;
        handle?: string;
        variantId?: string;
        variantTitle?: string;
        selectedOptions?: Array<{ name: string; value: string }>;
        quantity: number;
        unitPrice: number;
      }[];
      shippingInfo: OrderShipping;
      method?: string;
      discountId?: string;
    };
    const plan: PaymentPlan = isPaymentPlan(body.paymentPlan) ? body.paymentPlan : 'full';

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Geen producten in winkelwagen' }, { status: 400 });
    }

    if (!shippingInfo?.email || !shippingInfo?.firstName || !shippingInfo?.lastName) {
      return NextResponse.json({ error: 'Verzendgegevens ontbreken' }, { status: 400 });
    }

    // Wie (deels) bij levering betaalt of Klarna kiest, moet een volledig adres
    // en telefoonnummer opgeven: er is anders geen betaling om op terug te vallen,
    // en Klarna weigert een onvolledig factuuradres.
    const needsFullAddress = plan !== 'full' || isKlarnaMethod(method);
    if (needsFullAddress && (!shippingInfo.address || !shippingInfo.zipCode || !shippingInfo.city)) {
      return NextResponse.json({ error: 'Vul een volledig adres in' }, { status: 400 });
    }
    if (plan !== 'full' && !shippingInfo.phone) {
      return NextResponse.json({ error: 'Vul een telefoonnummer in voor de bezorging' }, { status: 400 });
    }
    // Voorraad: de winkelwagen kan oud zijn, dus vlak voor het betalen nog een
    // keer controleren of alles er nog ligt.
    const stockCheck = await checkCartStock(items);
    if (stockCheck.problem) {
      return NextResponse.json({ error: stockCheck.problem }, { status: 409 });
    }

    // Calculate totals. De regels uit de voorraadcontrole bevatten ook de
    // uitvoering (kleur, maat) waar de winkelwagen die niet meestuurde.
    const lineItems: OrderLineItem[] = stockCheck.lines.map(item => ({
      ...item,
      totalPrice: item.unitPrice * item.quantity,
    }));

    const subtotal = lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
    // Shipping: €29 transportkosten als er minstens 1 bureau in zit (Rhenus levering),
    // anders gratis boven €50 of €5,99 standaard. Zelfde logica als cart/checkout UI.
    const shipping = calculateShipping(items, subtotal);

    // Apply discount if provided
    let discountAmountApplied = 0;
    let discountCodeUsed: string | undefined;
    let discountIdToCount: string | undefined;
    if (discountId) {
      const discount = await getDiscountCode(discountId);
      if (discount) {
        const validation = validateDiscountCode(discount, subtotal);
        if (validation.valid) {
          discountAmountApplied = calculateDiscount(discount, subtotal);
          discountCodeUsed = discount.code;
          discountIdToCount = discount.id;
        }
      }
    }

    // Prijzen zijn inclusief BTW — BTW eruit berekenen
    const total = Math.max(0, subtotal + shipping - discountAmountApplied);
    const tax = total * 0.21 / 1.21;

    if (total <= 0) {
      return NextResponse.json({ error: 'Totaalbedrag moet hoger zijn dan €0,00' }, { status: 400 });
    }

    const { dueNow, dueOnDelivery } = splitPayment(total, plan);
    if (plan === 'deposit' && dueNow < MIN_DEPOSIT_AMOUNT) {
      return NextResponse.json(
        { error: 'Een aanbetaling is bij dit bedrag niet mogelijk. Kies een ander betaalmoment.' },
        { status: 400 }
      );
    }

    if (discountIdToCount) {
      await incrementDiscountUsage(discountIdToCount);
    }

    const orderId = generateOrderId();

    // Determine base URL for redirects + webhook.
    // Prefer NEXT_PUBLIC_BASE_URL because the Mollie redirect URL must be absolute.
    const host = request.headers.get('host') || 'localhost:3000';
    const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
    const protocol = isLocal ? 'http' : 'https';
    const requestBaseUrl = `${protocol}://${host}`;
    const publicBaseUrl = (process.env.NEXT_PUBLIC_BASE_URL || requestBaseUrl).trim();

    const ctx: CheckoutContext = {
      orderId,
      lineItems,
      shippingInfo,
      method,
      subtotal,
      shipping,
      discountAmount: discountAmountApplied,
      discountCode: discountCodeUsed,
      total,
      dueNow,
      dueOnDelivery,
      hasDesk: cartHasDesk(items),
      publicBaseUrl,
      requestBaseUrl,
      isLocal,
      locale: 'nl_NL',
    };

    const now = new Date().toISOString();
    const baseOrder = {
      id: orderId,
      subtotal,
      shipping,
      discount: discountAmountApplied || undefined,
      discountCode: discountCodeUsed,
      tax,
      total,
      currency: 'EUR',
      lineItems,
      shippingInfo,
      paymentPlan: plan,
      amountDueNow: dueNow,
      amountDueOnDelivery: dueOnDelivery,
      createdAt: now,
      updatedAt: now,
    };
    const discountLog = discountCodeUsed
      ? ` (discount: ${discountCodeUsed} -€${discountAmountApplied.toFixed(2)})`
      : '';

    // --- Alles bij levering: geen online betaling, order is direct bevestigd ---
    if (plan === 'on_delivery') {
      const order: Order = { ...baseOrder, status: 'on_delivery', paymentMethod: 'on_delivery' };
      await createOrder(order);
      console.log(`✅ Order ${orderId} created, betalen bij levering (€${total.toFixed(2)})${discountLog}`);
      return NextResponse.json({
        success: true,
        orderId,
        checkoutUrl: `/order-confirmation?order=${orderId}`,
      });
    }

    // --- Online betalen (volledig of aanbetaling): via Mollie ---
    let payment;
    try {
      payment = await createMolliePayment(ctx, plan);
    } catch (err) {
      if (err instanceof PaymentUnavailableError) {
        return NextResponse.json({ error: err.message }, { status: 502 });
      }
      throw err;
    }

    const order: Order = {
      ...baseOrder,
      paymentId: payment.id,
      paymentProvider: 'mollie',
      ...(payment.method ? { paymentMethod: payment.method } : {}),
      status: 'pending',
    };
    await createOrder(order);
    console.log(
      `✅ Order ${orderId} created, Mollie payment ${payment.id} (${payment.method || 'keuze bij Mollie'})` +
        (plan === 'deposit' ? ` (aanbetaling €${dueNow.toFixed(2)}, bij levering €${dueOnDelivery.toFixed(2)})` : '') +
        discountLog
    );
    return NextResponse.json({ success: true, orderId, checkoutUrl: payment.url });
  } catch (error: any) {
    console.error('❌ Checkout error:', error);
    return NextResponse.json(
      { error: error.message || 'Betaling aanmaken mislukt' },
      { status: 500 }
    );
  }
}
