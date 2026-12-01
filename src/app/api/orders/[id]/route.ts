import { NextRequest, NextResponse } from 'next/server';
import { getOrder, updateOrderStatus, updateOrderReferral, markOnlinePaymentReceived } from '@/lib/orderStore';
import { getStripeClient } from '@/lib/stripe';
import { getMollieClient } from '@/lib/mollie';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const order = await getOrder(id);
    if (!order) {
      return NextResponse.json({ success: false, error: 'Bestelling niet gevonden' }, { status: 404 });
    }

    // If order is still pending, check directly with the payment provider for the latest status.
    // This keeps the order-confirmation page accurate even if the webhook is delayed.
    if (order.status === 'pending') {
      // Mollie path (new orders)
      if (order.paymentProvider === 'mollie' && order.paymentId) {
        try {
          const mollie = await getMollieClient();
          const payment = await mollie.payments.get(order.paymentId);

          let newStatus: 'paid' | 'failed' | 'canceled' | 'expired' | null = null;
          if (payment.status === 'paid' || payment.status === 'authorized') newStatus = 'paid';
          else if (payment.status === 'failed') newStatus = 'failed';
          else if (payment.status === 'canceled') newStatus = 'canceled';
          else if (payment.status === 'expired') newStatus = 'expired';

          if (newStatus) {
            // 'paid', of 'deposit_paid' als dit een aanbetaling was.
            const updated =
              newStatus === 'paid'
                ? await markOnlinePaymentReceived(order.id, payment.method || undefined)
                : await updateOrderStatus(order.id, newStatus, payment.method || undefined);
            if (updated) {
              console.log(`✅ Order ${order.id} updated via direct Mollie check: ${updated.status}`);
              return NextResponse.json({ success: true, order: updated });
            }
          }
        } catch (mollieError) {
          console.error('⚠️ Could not check Mollie status:', mollieError);
        }
      }
      // Stripe path (legacy orders)
      else if (order.stripeSessionId) {
        try {
          const stripe = await getStripeClient();
          const session = await stripe.checkout.sessions.retrieve(order.stripeSessionId);

          if (session.payment_status === 'paid') {
            let paymentMethodType: string | undefined;
            try {
              if (session.payment_intent) {
                const paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent as string);
                if (paymentIntent.payment_method) {
                  const pm = await stripe.paymentMethods.retrieve(paymentIntent.payment_method as string);
                  paymentMethodType = pm.type;
                }
              }
            } catch (e) {
              console.log('⚠️ Could not retrieve payment method details:', e);
            }

            // 'paid', of 'deposit_paid' als dit een aanbetaling was.
            const updated = await markOnlinePaymentReceived(order.id, paymentMethodType);

            if (updated) {
              console.log(`✅ Order ${order.id} updated via direct Stripe check: ${updated.status}`);
              return NextResponse.json({ success: true, order: updated });
            }
          } else if (session.status === 'expired') {
            const updated = await updateOrderStatus(order.id, 'expired');
            if (updated) {
              console.log(`✅ Order ${order.id} updated via direct Stripe check: expired`);
              return NextResponse.json({ success: true, order: updated });
            }
          }
        } catch (stripeError) {
          console.error('⚠️ Could not check Stripe status:', stripeError);
        }
      }
    }

    return NextResponse.json({ success: true, order });
  } catch (error) {
    console.error('❌ Error fetching order:', error);
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}

// PATCH /api/orders/[id] — Update referral source
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const validSources = ['Google', 'Facebook', 'Via via'];
    if (!body.referralSource || !validSources.includes(body.referralSource)) {
      return NextResponse.json(
        { success: false, error: 'Ongeldige referral bron' },
        { status: 400 }
      );
    }

    const updated = await updateOrderReferral(id, body.referralSource);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Bestelling niet gevonden' },
        { status: 404 }
      );
    }

    console.log(`✅ Order ${id} referral source set to: ${body.referralSource}`);
    return NextResponse.json({ success: true, order: updated });
  } catch (error) {
    console.error('❌ Error updating referral source:', error);
    return NextResponse.json(
      { success: false, error: 'Server error' },
      { status: 500 }
    );
  }
}
