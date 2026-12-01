import { SITE } from '@/lib/site';
import { NextRequest, NextResponse } from 'next/server';
import { getStripeClient } from '@/lib/stripe';
import { getOrderByStripeSessionId, getOrderByPaymentId, updateOrderStatus, markOnlinePaymentReceived } from '@/lib/orderStore';
import crypto from 'crypto';
import Stripe from 'stripe';

// ============================================================
// Meta Conversions API (Server-Side Tracking)
// ============================================================
const META_PIXEL_ID = process.env.META_PIXEL_ID || '';
const META_CAPI_TOKEN = process.env.META_CAPI_ACCESS_TOKEN;

// Helper function to extract numeric ID from Shopify GID (same format as Google feed)
function extractProductId(item: any): string {
  // Prefer variantId if available (matches Google feed format)
  if (item.variantId) {
    // Extract numeric part from GID format: "gid://shopify/ProductVariant/55610429604164" -> "55610429604164"
    const variantId = item.variantId.split('/').pop() || item.variantId;
    return variantId;
  }
  // Fallback to productId, also extract numeric part if it's a GID
  if (item.productId) {
    const productId = item.productId.split('/').pop() || item.productId;
    return productId;
  }
  return item.handle || '';
}

async function sendMetaConversionEvent(order: any) {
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

    // Extract product IDs in the same format as Google feed (numeric variant IDs)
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
          event_id: `purchase_${order.id}`, // For deduplication with client-side pixel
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
      console.error(`❌ Meta CAPI error:`, result);
    }
  } catch (error) {
    console.error('❌ Meta CAPI: Failed to send event:', error);
  }
}

// ============================================================
// Stripe Webhook Handler
// ============================================================
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      console.error('❌ Stripe webhook: No signature');
      return NextResponse.json({ error: 'Missing signature' }, { status: 400 });
    }

    const stripe = await getStripeClient();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event: Stripe.Event;

    if (webhookSecret) {
      // Verify webhook signature
      try {
        event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      } catch (err: any) {
        console.error('❌ Stripe webhook signature verification failed:', err.message);
        return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
      }
    } else {
      // No webhook secret configured — parse the event directly (dev mode)
      console.log('⚠️ No STRIPE_WEBHOOK_SECRET configured, skipping signature verification');
      event = JSON.parse(body) as Stripe.Event;
    }

    console.log(`🔔 Stripe webhook received: ${event.type}`);

    // Handle checkout.session.completed event
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;

      console.log(`📦 Checkout session ${session.id} completed, payment_status: ${session.payment_status}`);

      // Find our order by Stripe session ID (nieuw: generieke payment-index, met legacy fallback)
      const order = await getOrderByPaymentId(session.id) || await getOrderByStripeSessionId(session.id);
      if (!order) {
        console.error(`❌ Order not found for Stripe session: ${session.id}`);
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }

      const isPaid = session.payment_status === 'paid';

      // Get payment method type from the session
      let paymentMethodType: string | undefined;
      if (session.payment_method_types && session.payment_method_types.length > 0) {
        // Try to get the actual used method from the payment intent
        try {
          if (session.payment_intent) {
            const paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent as string);
            if (paymentIntent.payment_method) {
              const pm = await stripe.paymentMethods.retrieve(paymentIntent.payment_method as string);
              paymentMethodType = pm.type; // e.g. 'ideal', 'card', 'bancontact'
            }
          }
        } catch (e) {
          console.log('⚠️ Could not retrieve payment method details:', e);
        }
      }

      // Update order. Bij een aanbetaling wordt de status 'deposit_paid'
      // (restbedrag volgt bij levering), anders 'paid'.
      const updatedOrder = isPaid
        ? await markOnlinePaymentReceived(order.id, paymentMethodType)
        : await updateOrderStatus(order.id, 'pending', paymentMethodType);

      console.log(`✅ Order ${order.id} updated to: ${updatedOrder?.status ?? 'pending'}`);

      // 🔥 Server-side tracking: Send Purchase event to Meta Conversions API
      if (isPaid && updatedOrder) {
        await sendMetaConversionEvent(updatedOrder);
      }
    }

    // Handle checkout.session.expired event
    if (event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session;
      const order = await getOrderByPaymentId(session.id) || await getOrderByStripeSessionId(session.id);
      if (order) {
        await updateOrderStatus(order.id, 'expired');
        console.log(`⏰ Order ${order.id} expired (Stripe session expired)`);
      }
    }

    // Handle payment_intent.payment_failed event
    if (event.type === 'payment_intent.payment_failed') {
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      const orderId = paymentIntent.metadata?.orderId;
      if (orderId) {
        await updateOrderStatus(orderId, 'failed');
        console.log(`❌ Order ${orderId} failed (payment_intent.payment_failed)`);
      }
    }

    return NextResponse.json({ received: true });

  } catch (error: any) {
    console.error('❌ Stripe webhook error:', error);
    // Always return 200 to Stripe, otherwise it will retry
    return NextResponse.json({ received: true, error: error.message });
  }
}



