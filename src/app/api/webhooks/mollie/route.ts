import { SITE } from '@/lib/site';
import { NextRequest, NextResponse } from 'next/server';
import { getMollieClient } from '@/lib/mollie';
import { getOrderByPaymentId, updateOrderStatus, markOnlinePaymentReceived, Order } from '@/lib/orderStore';
import crypto from 'crypto';

// ============================================================
// Meta Conversions API (Server-Side Tracking)
// ============================================================
const META_PIXEL_ID = process.env.META_PIXEL_ID || '';
const META_CAPI_TOKEN = process.env.META_CAPI_ACCESS_TOKEN;

function extractProductId(item: any): string {
  if (item.variantId) {
    const variantId = item.variantId.split('/').pop() || item.variantId;
    return variantId;
  }
  if (item.productId) {
    const productId = item.productId.split('/').pop() || item.productId;
    return productId;
  }
  return item.handle || '';
}

async function sendMetaConversionEvent(order: Order) {
  if (!META_CAPI_TOKEN || !META_PIXEL_ID) {
    console.log('⚠️ Meta CAPI: No access token configured, skipping server-side tracking');
    return;
  }

  try {
    const eventTime = Math.floor(Date.now() / 1000);
    const email = order.shippingInfo?.email?.toLowerCase().trim();
    const hashedEmail = email ? crypto.createHash('sha256').update(email).digest('hex') : undefined;
    const firstName = order.shippingInfo?.firstName?.toLowerCase().trim();
    const hashedFirstName = firstName ? crypto.createHash('sha256').update(firstName).digest('hex') : undefined;
    const lastName = order.shippingInfo?.lastName?.toLowerCase().trim();
    const hashedLastName = lastName ? crypto.createHash('sha256').update(lastName).digest('hex') : undefined;
    const zipCode = order.shippingInfo?.zipCode?.replace(/\s/g, '').toLowerCase();
    const hashedZipCode = zipCode ? crypto.createHash('sha256').update(zipCode).digest('hex') : undefined;
    const city = order.shippingInfo?.city?.toLowerCase().trim();
    const hashedCity = city ? crypto.createHash('sha256').update(city).digest('hex') : undefined;

    const contentIds = order.lineItems?.map((i: any) => extractProductId(i)) || [];
    const contents = order.lineItems?.map((i: any) => ({
      id: extractProductId(i),
      quantity: i.quantity,
      item_price: i.unitPrice,
    })) || [];

    const eventData = {
      data: [
        {
          event_name: 'Purchase',
          event_time: eventTime,
          event_id: `purchase_${order.id}`,
          event_source_url: `${SITE.url}/order-confirmation?order=${order.id}`,
          action_source: 'website',
          user_data: {
            em: hashedEmail ? [hashedEmail] : undefined,
            fn: hashedFirstName ? [hashedFirstName] : undefined,
            ln: hashedLastName ? [hashedLastName] : undefined,
            zp: hashedZipCode ? [hashedZipCode] : undefined,
            ct: hashedCity ? [hashedCity] : undefined,
            country: ['nl'],
          },
          custom_data: {
            currency: 'EUR',
            value: order.total,
            content_ids: contentIds,
            content_type: 'product',
            num_items: order.lineItems?.length || 0,
            contents,
            order_id: order.id,
          },
        },
      ],
    };

    const response = await fetch(
      `https://graph.facebook.com/v21.0/${META_PIXEL_ID}/events?access_token=${META_CAPI_TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData),
      }
    );

    const result = await response.json();
    if (response.ok) {
      console.log(`✅ Meta CAPI: Purchase event sent for order ${order.id}`, result);
    } else {
      console.error('❌ Meta CAPI error:', result);
    }
  } catch (error) {
    console.error('❌ Meta CAPI: Failed to send event:', error);
  }
}

// ============================================================
// Mollie Webhook Handler
// ============================================================
// Mollie sends a POST request with `id=tr_xxxxx` as form-encoded body.
// We must then GET the payment from Mollie to fetch the latest status.
// Mollie expects a 2xx response within a few seconds. Errors trigger retries.
//
// Docs: https://docs.mollie.com/overview/webhooks
// ============================================================

function mapMolliePaymentStatus(status: string): Order['status'] {
  switch (status) {
    case 'paid':
      return 'paid';
    case 'authorized':
      // For pay-later methods like Klarna; treat as paid for our flow.
      return 'paid';
    case 'failed':
      return 'failed';
    case 'canceled':
      return 'canceled';
    case 'expired':
      return 'expired';
    case 'open':
    case 'pending':
    default:
      return 'pending';
  }
}

export async function POST(request: NextRequest) {
  let paymentId: string | null = null;

  try {
    // Mollie sends application/x-www-form-urlencoded with `id=tr_xxx`
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const json = await request.json();
      paymentId = (json?.id as string) || null;
    } else {
      const text = await request.text();
      const params = new URLSearchParams(text);
      paymentId = params.get('id');
    }

    if (!paymentId) {
      console.error('❌ Mollie webhook: missing payment id in body');
      return NextResponse.json({ error: 'Missing payment id' }, { status: 400 });
    }

    const mollie = await getMollieClient();
    const payment = await mollie.payments.get(paymentId);

    console.log(`🔔 Mollie webhook: payment ${payment.id} status=${payment.status}`);

    const order = await getOrderByPaymentId(payment.id);
    if (!order) {
      console.error(`❌ Order not found for Mollie payment ${payment.id}`);
      // Still return 200 so Mollie doesn't keep retrying for an unknown order
      return NextResponse.json({ received: true });
    }

    const newStatus = mapMolliePaymentStatus(payment.status);
    const paymentMethodUsed = payment.method || undefined;
    const paidAt = payment.status === 'paid' ? new Date().toISOString() : undefined;

    // Betaling binnen: bij een aanbetaling wordt de order 'deposit_paid' (rest bij
    // levering), anders 'paid'. Een order die al bevestigd is blijft zoals hij is,
    // zodat een herhaalde melding een afgehandelde bestelling niet terugzet.
    const alreadyConfirmed = order.status === 'paid' || order.status === 'deposit_paid';
    const updatedOrder =
      newStatus === 'paid'
        ? alreadyConfirmed
          ? order
          : await markOnlinePaymentReceived(order.id, paymentMethodUsed)
        : await updateOrderStatus(order.id, newStatus, paymentMethodUsed, paidAt);
    console.log(`✅ Order ${order.id} updated to status=${updatedOrder?.status || newStatus} method=${paymentMethodUsed || 'unknown'}`);

    // Server-side Meta CAPI tracking on successful payment.
    if (newStatus === 'paid' && updatedOrder && !alreadyConfirmed) {
      await sendMetaConversionEvent(updatedOrder);
    }

    // Fan-out naar extern CRM. Niet kritiek: faalstil.
    const crmUrl = process.env.CRM_MOLLIE_WEBHOOK_URL;
    if (crmUrl && paymentId) {
      fetch(crmUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `id=${encodeURIComponent(paymentId)}`,
        signal: AbortSignal.timeout(2000),
      }).catch((err) => {
        console.error("CRM fan-out faalde (niet kritiek):", err?.message ?? err);
      });
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('❌ Mollie webhook error:', error);
    // Mollie retries on non-2xx, so respond 200 unless we want a retry on transient errors.
    return NextResponse.json({ received: true, error: error.message });
  }
}

// Some Mollie validators / health checks may issue GET to the webhook URL.
export async function GET() {
  return NextResponse.json({ ok: true });
}
