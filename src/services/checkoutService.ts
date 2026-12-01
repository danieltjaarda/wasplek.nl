// ============================================================
// Checkout Service — Stripe Checkout (hosted), Klarna via Mollie,
// en (deels) betalen bij levering
// ============================================================

import type { PaymentPlan } from '@/lib/paymentPlans';

interface CartItem {
  product: {
    id: string;
    name: string;
    price: number;
    image: string;
    handle?: string;
    variantId?: string;
    selectedOptions?: Array<{ name: string; value: string }>;
    variantTitle?: string;
  };
  quantity: number;
}

interface ShippingInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address: string;
  city: string;
  zipCode: string;
  country: string;
}

interface CheckoutResult {
  success: boolean;
  checkoutUrl?: string;
  orderId?: string;
  error?: string;
}

/**
 * Create a Stripe Checkout Session and redirect the user to Stripe's hosted checkout page.
 * This replaces the old Mollie checkout flow.
 */
export async function createStripeCheckout(
  cartItems: CartItem[],
  shippingInfo: ShippingInfo,
  method?: string,
  discountId?: string,
  paymentPlan: PaymentPlan = 'full'
): Promise<CheckoutResult> {
  try {
    const items = cartItems.map(item => {
      // Build variant title from selectedOptions or title property
      const selectedOptions = (item.product as any).selectedOptions as Array<{name: string; value: string}> | undefined;
      const variantTitle = (item.product as any).variantTitle
        || (selectedOptions && selectedOptions.length > 0
          ? selectedOptions.map(o => o.value).join(' / ')
          : undefined);

      return {
        productId: item.product.id,
        productName: item.product.name,
        productImage: item.product.image,
        handle: item.product.handle,
        variantId: item.product.variantId,
        variantTitle,
        selectedOptions: selectedOptions || [],
        quantity: item.quantity,
        unitPrice: item.product.price,
      };
    });

    const response = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, shippingInfo, method, discountId, paymentPlan }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      return { success: false, error: data.error || 'Betaling aanmaken mislukt' };
    }

    return {
      success: true,
      checkoutUrl: data.checkoutUrl,
      orderId: data.orderId,
    };
  } catch (error: any) {
    console.error('❌ Checkout error:', error);
    return { success: false, error: error.message || 'Er ging iets mis' };
  }
}

// ============================================================
// Legacy exports (for backwards compatibility during migration)
// ============================================================

/** @deprecated Use createStripeCheckout instead */
export async function createCheckout() {
  console.warn('createCheckout() is deprecated. Use createStripeCheckout() instead.');
}

/** @deprecated Use createStripeCheckout instead */
export const createMollieCheckout = createStripeCheckout;
