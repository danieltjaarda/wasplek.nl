import { kvGet, kvSet, kvDel, kvKeys, kvIncr } from './redis';
import type { PaymentPlan } from './paymentPlans';
import { syncOrderStock, removeOrderStock } from './stockLedger';
import { revalidateStorefront } from './storefrontCache';

/** Voorraad bijwerken voor een bestelling en, als die verandert, de winkelpagina's verversen. */
async function updateStockFor(order: Order): Promise<void> {
  if (await syncOrderStock(order)) {
    revalidateStorefront(`voorraad gewijzigd door ${order.id} (${order.status})`);
  }
}

// ============================================================
// Order types
// ============================================================

export interface OrderLineItem {
  productId: string;
  productName: string;
  productImage: string;
  handle?: string;
  variantId?: string;
  variantTitle?: string;
  selectedOptions?: Array<{ name: string; value: string }>;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderShipping {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address: string;
  city: string;
  zipCode: string;
  country: string;
}

export interface Order {
  id: string;                   // Our internal order ID (e.g. WASPLEK-xxx)
  paymentId?: string;           // Provider payment/session ID (Mollie tr_xxx or Stripe cs_xxx)
  paymentProvider?: 'mollie' | 'stripe';
  /** @deprecated Use paymentId instead — kept for backward compat with old orders */
  stripeSessionId?: string;
  /**
   * pending       online betaling nog niet binnen
   * paid          volledig betaald
   * deposit_paid  aanbetaling binnen, restbedrag volgt bij levering
   * on_delivery   bevestigde bestelling, hele bedrag volgt bij levering
   */
  status: 'pending' | 'paid' | 'deposit_paid' | 'on_delivery' | 'failed' | 'canceled' | 'expired' | 'refunded';
  paymentMethod?: string;       // e.g. 'ideal', 'creditcard', 'bancontact'

  // Betaalmoment (ontbreekt bij oude orders = 'full')
  paymentPlan?: PaymentPlan;
  amountDueNow?: number;        // online te betalen bij het bestellen
  amountDueOnDelivery?: number; // deel dat bij levering betaald wordt
  depositPaidAt?: string;       // moment waarop de aanbetaling binnenkwam
  deliveryPaidAt?: string;      // moment waarop het bedrag bij levering is ontvangen

  // Amounts
  subtotal: number;
  shipping: number;
  discount?: number;            // Discount amount applied
  discountCode?: string;        // Discount code used
  tax: number;
  total: number;
  currency: string;
  
  // Details
  lineItems: OrderLineItem[];
  shippingInfo: OrderShipping;
  
  // Referral source (how did customer find us?)
  referralSource?: 'Google' | 'Facebook' | 'Via via';
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
}

// ============================================================
// Key structure
// ============================================================
const ORDER_PREFIX = 'order:';
const ORDER_BY_STRIPE_PREFIX = 'order_stripe:'; // legacy index, kept for backward compat
const ORDER_BY_PAYMENT_PREFIX = 'order_payment:'; // generic provider-agnostic index

// ============================================================
// CRUD
// ============================================================

export async function createOrder(order: Order): Promise<Order> {
  await kvSet(`${ORDER_PREFIX}${order.id}`, order);
  // Generic payment ID index (Mollie + new Stripe orders)
  if (order.paymentId) {
    await kvSet(`${ORDER_BY_PAYMENT_PREFIX}${order.paymentId}`, order.id);
  }
  // Legacy Stripe session ID index (kept for backward compat with existing orders)
  if (order.stripeSessionId) {
    await kvSet(`${ORDER_BY_STRIPE_PREFIX}${order.stripeSessionId}`, order.id);
  }
  // Betalen bij levering is meteen een bevestigde bestelling: van de voorraad af.
  if (isConfirmedOrderStatus(order.status)) {
    await updateStockFor(order);
  }
  return order;
}

export async function getOrder(orderId: string): Promise<Order | null> {
  return kvGet<Order>(`${ORDER_PREFIX}${orderId}`);
}

export async function getOrderByPaymentId(paymentId: string): Promise<Order | null> {
  const orderId = await kvGet<string>(`${ORDER_BY_PAYMENT_PREFIX}${paymentId}`);
  if (!orderId) return null;
  return getOrder(orderId);
}

export async function getOrderByStripeSessionId(stripeSessionId: string): Promise<Order | null> {
  const orderId = await kvGet<string>(`${ORDER_BY_STRIPE_PREFIX}${stripeSessionId}`);
  if (!orderId) return null;
  return getOrder(orderId);
}

export async function updateOrderStatus(
  orderId: string,
  status: Order['status'],
  paymentMethod?: string,
  paidAt?: string
): Promise<Order | null> {
  const order = await getOrder(orderId);
  if (!order) return null;

  const wasConfirmed = isConfirmedOrderStatus(order.status);
  order.status = status;
  order.updatedAt = new Date().toISOString();
  if (paymentMethod) order.paymentMethod = paymentMethod;
  if (paidAt) order.paidAt = paidAt;

  await kvSet(`${ORDER_PREFIX}${order.id}`, order);
  // Voorraad: erbij als de order bevestigd raakt, eraf als hij vervalt.
  if (wasConfirmed || isConfirmedOrderStatus(status)) {
    await updateStockFor(order);
  }
  return order;
}

/**
 * De online betaling is binnen. Bij een aanbetaling is de order daarmee nog
 * niet volledig betaald: die krijgt status 'deposit_paid' en houdt een open
 * bedrag voor bij levering.
 */
export async function markOnlinePaymentReceived(
  orderId: string,
  paymentMethod?: string
): Promise<Order | null> {
  const order = await getOrder(orderId);
  if (!order) return null;

  const now = new Date().toISOString();
  if (order.paymentPlan === 'deposit') {
    order.status = 'deposit_paid';
    order.depositPaidAt = now;
  } else {
    order.status = 'paid';
    order.paidAt = now;
  }
  order.updatedAt = now;
  if (paymentMethod) order.paymentMethod = paymentMethod;

  await kvSet(`${ORDER_PREFIX}${order.id}`, order);
  await updateStockFor(order);
  return order;
}

/**
 * Het bedrag bij levering is ontvangen: de order is nu volledig betaald.
 * Alleen zinvol voor orders met status 'deposit_paid' of 'on_delivery'.
 */
export async function markDeliveryPaymentReceived(orderId: string): Promise<Order | null> {
  const order = await getOrder(orderId);
  if (!order) return null;
  if (order.status !== 'deposit_paid' && order.status !== 'on_delivery') return null;

  const now = new Date().toISOString();
  order.status = 'paid';
  order.paidAt = now;
  order.deliveryPaidAt = now;
  order.updatedAt = now;

  await kvSet(`${ORDER_PREFIX}${order.id}`, order);
  return order;
}

/** Bevestigde bestelling: betaald, aanbetaald of afgesproken om bij levering te betalen. */
export function isConfirmedOrderStatus(status: Order['status']): boolean {
  return status === 'paid' || status === 'deposit_paid' || status === 'on_delivery';
}

/** Bedrag dat nu nog openstaat voor bij levering. */
export function openAmountOnDelivery(order: Order): number {
  if (order.status !== 'deposit_paid' && order.status !== 'on_delivery') return 0;
  return order.amountDueOnDelivery ?? 0;
}

/** Bedrag dat daadwerkelijk ontvangen is. */
export function amountReceived(order: Order): number {
  if (order.status === 'paid') return order.total;
  if (order.status === 'deposit_paid') return order.amountDueNow ?? 0;
  return 0;
}

export async function updateOrderReferral(
  orderId: string,
  referralSource: Order['referralSource']
): Promise<Order | null> {
  const order = await getOrder(orderId);
  if (!order) return null;

  order.referralSource = referralSource;
  order.updatedAt = new Date().toISOString();

  await kvSet(`${ORDER_PREFIX}${order.id}`, order);
  return order;
}

export async function getAllOrders(): Promise<Order[]> {
  const keys = await kvKeys(`${ORDER_PREFIX}*`);
  const orders: Order[] = [];
  for (const key of keys) {
    const order = await kvGet<Order>(key);
    if (order && order.id) orders.push(order); // Filter out stripe index entries
  }
  return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ============================================================
// Delete order
// ============================================================

export async function deleteOrder(orderId: string): Promise<boolean> {
  const order = await getOrder(orderId);
  if (!order) return false;

  await kvDel(`${ORDER_PREFIX}${order.id}`);
  if (order.paymentId) {
    await kvDel(`${ORDER_BY_PAYMENT_PREFIX}${order.paymentId}`);
  }
  if (order.stripeSessionId) {
    await kvDel(`${ORDER_BY_STRIPE_PREFIX}${order.stripeSessionId}`);
  }
  if (isConfirmedOrderStatus(order.status) && (await removeOrderStock(order.id))) {
    revalidateStorefront(`voorraad vrijgegeven door verwijderen van ${order.id}`);
  }

  return true;
}

// ============================================================
// Generate order ID
// ============================================================
export function generateOrderId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `WASPLEK-${timestamp}-${random}`;
}

// ============================================================
// Invoice numbering (starts at 1500)
// ============================================================
const INVOICE_COUNTER_KEY = 'invoice_counter';
const INVOICE_PREFIX = 'invoice_number:';
const INVOICE_START = 1499; // counter starts at 0, first incr gives 1500

export async function getInvoiceNumber(orderId: string): Promise<number> {
  const existing = await kvGet<number>(`${INVOICE_PREFIX}${orderId}`);
  if (existing) return existing;

  const counterValue = await kvIncr(INVOICE_COUNTER_KEY);
  const invoiceNumber = INVOICE_START + counterValue;

  await kvSet(`${INVOICE_PREFIX}${orderId}`, invoiceNumber);
  return invoiceNumber;
}
