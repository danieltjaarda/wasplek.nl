/**
 * Triple Whale Pixel Tracking Helpers
 * 
 * Gebruik deze helpers om e-commerce events te tracken:
 * - AddToCart
 * - Purchase
 * - ViewItem
 * - etc.
 */

/**
 * Check if Triple Whale Pixel is loaded and ready
 */
export function isTriplePixelReady(): boolean {
  if (typeof window === 'undefined') return false;
  return typeof (window as any).TriplePixel === 'function' && 
         (window as any).TriplePixel('State') === 'Ready';
}

/**
 * Extract numeric ID from Shopify GraphQL ID
 * Converts "gid://shopify/Product/4428522618989" to "4428522618989"
 */
function extractShopifyId(gid: string | undefined | null): string {
  if (!gid) return '';
  
  // If already numeric, return as is
  if (/^\d+$/.test(gid)) return gid;
  
  // Extract numeric ID from GraphQL format: gid://shopify/Product/4428522618989
  const match = gid.match(/\/(\d+)$/);
  return match ? match[1] : gid;
}

/**
 * Track AddToCart event
 * Triple Whale format: TriplePixel('AddToCart', {item: 'product_id', q: quantity, v: 'variant_id'})
 */
export function trackAddToCart(product: {
  item: string; // Product ID (Shopify product ID)
  q: number; // Quantity
  v: string; // Variant ID (Shopify variant ID)
}) {
  if (!isTriplePixelReady()) {
    console.warn('Triple Whale Pixel not ready, AddToCart event skipped');
    return;
  }

  try {
    // Extract numeric IDs from Shopify GraphQL format if needed
    const itemId = extractShopifyId(product.item);
    const variantId = extractShopifyId(product.v);
    
    if (!itemId || !variantId) {
      console.warn('🐋 Triple Whale - Missing item or variant ID:', { item: product.item, v: product.v });
      return;
    }
    
    (window as any).TriplePixel('AddToCart', {
      item: itemId,
      q: product.q,
      v: variantId,
    });
    console.log('🐋 Triple Whale - AddToCart tracked:', { item: itemId, q: product.q, v: variantId });
  } catch (error) {
    console.error('Error tracking Triple Whale AddToCart:', error);
  }
}

/**
 * Track Purchase event
 */
export function trackPurchase(order: {
  order_id: string;
  total: number;
  currency?: string;
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
  }>;
}) {
  if (!isTriplePixelReady()) {
    console.warn('Triple Whale Pixel not ready, Purchase event skipped');
    return;
  }

  try {
    (window as any).TriplePixel('Purchase', {
      order_id: order.order_id,
      total: order.total,
      currency: order.currency || 'EUR',
      items: order.items,
    });
    console.log('🐋 Triple Whale - Purchase tracked:', order.order_id);
  } catch (error) {
    console.error('Error tracking Triple Whale Purchase:', error);
  }
}

/**
 * Track ViewItem event (product view)
 */
export function trackViewItem(product: {
  id: string;
  name: string;
  price: number;
  category?: string;
  variant?: string;
}) {
  if (!isTriplePixelReady()) {
    console.warn('Triple Whale Pixel not ready, ViewItem event skipped');
    return;
  }

  try {
    (window as any).TriplePixel('ViewItem', {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      category: product.category,
      variant: product.variant,
    });
    console.log('🐋 Triple Whale - ViewItem tracked:', product.name);
  } catch (error) {
    console.error('Error tracking Triple Whale ViewItem:', error);
  }
}

/**
 * Track custom event
 */
export function trackCustomEvent(eventName: string, data?: Record<string, any>) {
  if (!isTriplePixelReady()) {
    console.warn('Triple Whale Pixel not ready, custom event skipped');
    return;
  }

  try {
    (window as any).TriplePixel(eventName, data || {});
    console.log('🐋 Triple Whale - Custom event tracked:', eventName, data);
  } catch (error) {
    console.error('Error tracking Triple Whale custom event:', error);
  }
}

// TypeScript declaration
declare global {
  interface Window {
    TriplePixel: (...args: any[]) => any;
  }
}

