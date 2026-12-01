'use client';

import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle, Package, Truck, Mail, XCircle, Clock, ArrowLeft, Search, ThumbsUp, Users } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';

interface OrderData {
  id: string;
  status: string;
  total: number;
  subtotal: number;
  shipping: number;
  tax: number;
  currency: string;
  paymentMethod?: string;
  paymentPlan?: 'full' | 'deposit' | 'on_delivery';
  amountDueNow?: number;
  amountDueOnDelivery?: number;
  lineItems: {
    productName: string;
    productImage: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
  shippingInfo: {
    firstName: string;
    lastName: string;
    email: string;
    address: string;
    city: string;
    zipCode: string;
    country: string;
  };
  referralSource?: string;
  createdAt: string;
  paidAt?: string;
}

// Bevestigde bestelling: volledig betaald, aanbetaald, of afgesproken om bij levering te betalen.
const isConfirmedStatus = (status: string) =>
  status === 'paid' || status === 'deposit_paid' || status === 'on_delivery';

export default function OrderConfirmationPage() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order');
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const purchaseTrackedRef = useRef(false);
  const clearCart = useCartStore(state => state.clearCart);
  
  // Referral popup state
  const [showReferralPopup, setShowReferralPopup] = useState(false);
  const [referralSubmitted, setReferralSubmitted] = useState(false);
  const [referralSubmitting, setReferralSubmitting] = useState(false);
  const referralShownRef = useRef(false);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      setError('Geen bestelnummer gevonden');
      return;
    }

    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        const data = await res.json();
        if (data.success && data.order) {
          setOrder(data.order);
          // De checkout laat de winkelwagen staan tot de betaling binnen is.
          if (isConfirmedStatus(data.order.status)) clearCart();
          
          // Track Purchase event ONCE when the order is confirmed
          // (betaald, aanbetaald of betalen bij levering)
          if (isConfirmedStatus(data.order.status) && !purchaseTrackedRef.current) {
            // Helper function to extract numeric ID from Shopify GID (same format as Google feed)
            const extractProductId = (item: any): string => {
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
            };

            // Track GTM purchase event immediately (doesn't need to wait)
            if (typeof window !== 'undefined' && (window as any).dataLayer) {
              (window as any).dataLayer.push({
                event: 'purchase',
                ecommerce: {
                  transaction_id: data.order.id,
                  value: data.order.total,
                  currency: 'EUR',
                  shipping: data.order.shipping,
                  tax: data.order.tax,
                  items: data.order.lineItems?.map((i: any) => ({
                    item_id: extractProductId(i),
                    item_name: i.productName,
                    price: i.unitPrice,
                    quantity: i.quantity,
                  })) || [],
                },
              });
              console.log('✅ GTM: purchase event pushed', data.order.id);
            }

            // Wait for Meta Pixel to be available and initialized
            let retryCount = 0;
            const maxRetries = 15; // 15 retries = 3 seconds total (200ms * 15)
            const trackPurchase = () => {
              if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
                // Use eventID for deduplication with server-side CAPI event
                const eventId = `purchase_${data.order.id}`;
                const contentIds = data.order.lineItems?.map((i: any) => extractProductId(i)) || [];
                window.fbq('track', 'Purchase', {
                  content_type: 'product',
                  content_ids: contentIds,
                  value: data.order.total,
                  currency: 'EUR',
                  num_items: data.order.lineItems?.length || 0,
                }, { eventID: eventId });
                console.log('✅ Meta Pixel: Purchase tracked (eventID:', eventId, ')', data.order.id, 'content_ids:', contentIds);
                purchaseTrackedRef.current = true;
              } else {
                // Retry after a short delay if fbq is not ready yet
                retryCount++;
                if (retryCount < maxRetries) {
                  setTimeout(trackPurchase, 200);
                } else {
                  console.warn('⚠️ Meta Pixel: fbq not available after', maxRetries, 'retries, purchase event not tracked');
                  // Mark as tracked anyway to prevent infinite retries
                  purchaseTrackedRef.current = true;
                }
              }
            };

            // Start tracking with initial delay to allow Meta Pixel to initialize
            setTimeout(trackPurchase, 1000);
          }

          // Show referral popup when order is confirmed (only once)
          if (isConfirmedStatus(data.order.status) && !referralShownRef.current && !data.order.referralSource) {
            referralShownRef.current = true;
            // Show popup after a short delay so user sees the confirmation first
            setTimeout(() => setShowReferralPopup(true), 1500);
          }

          // Stop polling for any final status (paid, failed, canceled, expired)
          if (['paid', 'deposit_paid', 'on_delivery', 'failed', 'canceled', 'expired', 'refunded'].includes(data.order.status)) {
            // Mark as tracked if status is final (prevents further polling)
            if (!isConfirmedStatus(data.order.status) || purchaseTrackedRef.current) {
              purchaseTrackedRef.current = true;
            }
          }
        } else {
          setError(data.error || 'Bestelling niet gevonden');
        }
      } catch (e) {
        setError('Kon bestelling niet ophalen');
      } finally {
        setLoading(false);
      }
    };

    // First fetch immediately
    fetchOrder();
    // Then retry quickly — Stripe status updates within seconds
    // The API endpoint checks directly with Stripe, so this should resolve fast
    let pollCount = 0;
    const interval = setInterval(() => {
      pollCount++;
      // Stop if already tracked or status is final
      if (purchaseTrackedRef.current) { clearInterval(interval); return; }
      // Stop after 30 attempts (60 seconds)
      if (pollCount > 30) { clearInterval(interval); return; }
      fetchOrder();
    }, 2000); // Check every 2 seconds
    
    return () => clearInterval(interval);
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-black rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-900">Betaling verifiëren...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm p-8 text-center mx-4">
          <XCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Oeps!</h1>
          <p className="text-gray-900 mb-6">{error || 'Bestelling niet gevonden'}</p>
          <Link href="/" className="inline-block bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-colors">
            Terug naar Home
          </Link>
        </div>
      </div>
    );
  }

  const isFullyPaid = order.status === 'paid';
  const isDepositPaid = order.status === 'deposit_paid';
  const isOnDelivery = order.status === 'on_delivery';
  // "isPaid" = bevestigde bestelling (groene melding), ook als er nog een bedrag bij levering openstaat.
  const isPaid = isConfirmedStatus(order.status);
  const isPending = order.status === 'pending';
  const isFailed = order.status === 'failed' || order.status === 'canceled' || order.status === 'expired';
  const dueOnDelivery = isDepositPaid || isOnDelivery ? order.amountDueOnDelivery ?? 0 : 0;
  const paidNow = isDepositPaid ? order.amountDueNow ?? 0 : 0;

  const handleReferralSelect = async (source: 'Google' | 'Facebook' | 'Via via') => {
    setReferralSubmitting(true);
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referralSource: source }),
      });
      setReferralSubmitted(true);
      setTimeout(() => setShowReferralPopup(false), 1500);
    } catch (e) {
      console.error('Could not save referral source:', e);
      setShowReferralPopup(false);
    } finally {
      setReferralSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 md:py-12">
      <div className="max-w-2xl mx-auto px-4">
        {/* Status Banner */}
        <div className={`rounded-2xl p-8 mb-6 text-center ${
          isPaid ? 'bg-green-50' : isPending ? 'bg-yellow-50' : 'bg-red-50'
        }`}>
          {isPaid && <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />}
          {isPending && <Clock className="h-16 w-16 text-yellow-500 mx-auto mb-4" />}
          {isFailed && <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />}

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
            {isPaid && 'Bedankt voor je bestelling!'}
            {isPending && 'Betaling wordt verwerkt...'}
            {isFailed && 'Betaling niet gelukt'}
          </h1>
          <p className="text-gray-900">
            {isFullyPaid && 'Je bestelling is bevestigd en wordt zo snel mogelijk verwerkt.'}
            {isDepositPaid && `Je aanbetaling van €${paidNow.toFixed(2)} is ontvangen. Het restbedrag van €${dueOnDelivery.toFixed(2)} betaal je bij levering.`}
            {isOnDelivery && `Je bestelling is bevestigd. Je betaalt €${dueOnDelivery.toFixed(2)} bij levering.`}
            {isPending && 'We wachten nog op de bevestiging van je betaling.'}
            {isFailed && 'De betaling is niet gelukt. Probeer het opnieuw.'}
          </p>
        </div>

        {/* Order Details Card */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden mb-6">
          {/* Order number header */}
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-900">Bestelnummer</p>
              <p className="text-lg font-bold text-gray-900">{order.id}</p>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
              isPaid ? 'bg-green-100 text-green-700' : isPending ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
            }`}>
              {isFullyPaid && '✓ Betaald'}
              {isDepositPaid && '✓ Aanbetaling voldaan'}
              {isOnDelivery && '✓ Betalen bij levering'}
              {isPending && '⏳ In afwachting'}
              {isFailed && '✕ Mislukt'}
            </div>
          </div>

          {/* Line items */}
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-3">Producten</h3>
            <div className="space-y-3">
              {order.lineItems.map((item, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0 relative">
                    {item.productImage && item.productImage !== '/placeholder.jpg' ? (
                      <Image src={item.productImage} alt={item.productName} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-900 text-xl">📦</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm">{item.productName}</p>
                    <p className="text-sm text-gray-900">{item.quantity}× €{item.unitPrice.toFixed(2)}</p>
                  </div>
                  <div className="font-medium text-gray-900 text-sm">
                    €{item.totalPrice.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="px-6 py-4 border-b border-gray-100 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-900">Subtotaal</span>
              <span>€{order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-900">Verzending</span>
              <span>{order.shipping === 0 ? 'Gratis' : `€${order.shipping.toFixed(2)}`}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-900">Waarvan BTW (21%)</span>
              <span>€{order.tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-gray-100">
              <span>Totaal <span className="text-xs font-normal text-gray-900">(incl. BTW)</span></span>
              <span>€{order.total.toFixed(2)}</span>
            </div>
            {dueOnDelivery > 0 && (
              <div className="pt-2 border-t border-gray-100 space-y-2">
                {isDepositPaid && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-900">Aanbetaald</span>
                    <span>€{paidNow.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-semibold">
                  <span>Te betalen bij levering</span>
                  <span>€{dueOnDelivery.toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Shipping info */}
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-2">Verzendadres</h3>
            <div className="text-sm text-gray-900">
              <p>{order.shippingInfo.firstName} {order.shippingInfo.lastName}</p>
              <p>{order.shippingInfo.address}</p>
              <p>{order.shippingInfo.zipCode} {order.shippingInfo.city}</p>
              <p>{order.shippingInfo.country}</p>
            </div>
          </div>

          {/* Timeline */}
          {isPaid && (
            <div className="px-6 py-4">
              <h3 className="font-semibold text-gray-900 mb-4">Wat nu?</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Mail className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm text-gray-900">Bevestigingsmail verstuurd</p>
                    <p className="text-sm text-gray-900">Naar {order.shippingInfo.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Package className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm text-gray-900">Bestelling wordt ingepakt</p>
                    <p className="text-sm text-gray-900">Binnen 1 werkdag</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Truck className="w-4 h-4 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm text-gray-900">Gratis bezorging</p>
                    <p className="text-sm text-gray-900">Binnen 1-3 werkdagen</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          {isFailed && (
            <Link
              href="/checkout"
              className="flex-1 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-colors text-center"
            >
              Opnieuw afrekenen
            </Link>
          )}
          <Link
            href="/wasmachinekasten"
            className="flex-1 bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-colors text-center"
          >
            Verder Winkelen
          </Link>
          <Link
            href="/"
            className="flex-1 bg-white text-gray-900 px-6 py-3 rounded-xl font-semibold hover:bg-gray-100 transition-colors text-center border border-gray-200 flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Terug naar Home
          </Link>
        </div>
      </div>

      {/* Referral Source Popup */}
      {showReferralPopup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative animate-in zoom-in-95 duration-300">
            {!referralSubmitted ? (
              <>
                <h2 className="text-xl font-bold text-gray-900 text-center mb-2">
                  Door welk platform kent u ons?
                </h2>
                <p className="text-sm text-gray-900 text-center mb-6">
                  Help ons verbeteren door te laten weten hoe u ons gevonden heeft.
                </p>
                <div className="space-y-3">
                  <button
                    onClick={() => handleReferralSelect('Google')}
                    disabled={referralSubmitting}
                    className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-gray-200 hover:border-black hover:bg-gray-50 transition-all duration-200 group disabled:opacity-50"
                  >
                    <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-100 transition-colors">
                      <Search className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-gray-900">Google</p>
                      <p className="text-sm text-gray-900">Via een zoekopdracht</p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleReferralSelect('Facebook')}
                    disabled={referralSubmitting}
                    className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-gray-200 hover:border-black hover:bg-gray-50 transition-all duration-200 group disabled:opacity-50"
                  >
                    <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-100 transition-colors">
                      <ThumbsUp className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-gray-900">Facebook</p>
                      <p className="text-sm text-gray-900">Via een advertentie of post</p>
                    </div>
                  </button>

                  <button
                    onClick={() => handleReferralSelect('Via via')}
                    disabled={referralSubmitting}
                    className="w-full flex items-center gap-4 p-4 rounded-xl border-2 border-gray-200 hover:border-black hover:bg-gray-50 transition-all duration-200 group disabled:opacity-50"
                  >
                    <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center flex-shrink-0 group-hover:bg-green-100 transition-colors">
                      <Users className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-gray-900">Via via</p>
                      <p className="text-sm text-gray-900">Aanbevolen door iemand</p>
                    </div>
                  </button>
                </div>

                <button
                  onClick={() => setShowReferralPopup(false)}
                  className="mt-4 w-full text-center text-sm text-gray-900 hover:opacity-70 transition-colors"
                >
                  Overslaan
                </button>
              </>
            ) : (
              <div className="text-center py-4">
                <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-3" />
                <h2 className="text-xl font-bold text-gray-900 mb-1">Bedankt!</h2>
                <p className="text-sm text-gray-900">We waarderen je feedback.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
