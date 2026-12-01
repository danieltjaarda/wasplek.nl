'use client';

import { KAST_VAST, keuzeTekst } from '@/lib/kast';
import { useState, Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { X, Plus, Minus, ShoppingBag, Truck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCartStore } from '@/store/useCartStore';
import { useMarketingConsent } from '@/contexts/CookieConsentContext';
import { useMetaPixelTracking, cartItemsToMetaPixel } from '@/lib/metaPixel';
import { useGTMDataLayer } from '@/components/GoogleTagManager';
import { Translations, Locale, useTranslation } from '@/lib/i18n-shared';
import { calculateShipping, cartHasDesk, FREE_SHIPPING_THRESHOLD } from '@/lib/shipping';

interface CartProps {
  translations: Translations;
  locale: Locale;
}

export default function Cart({ translations, locale }: CartProps) {
  const { t } = useTranslation(translations);
  const { 
    items, 
    isOpen, 
    toggleCart, 
    removeItem, 
    updateQuantity, 
    getTotalPrice,
    clearCart 
  } = useCartStore();

  // Meta Pixel tracking
  const hasMarketingConsent = useMarketingConsent();
  const { trackInitiateCheckout } = useMetaPixelTracking(hasMarketingConsent);
  const { pushBeginCheckout } = useGTMDataLayer();

  const total = getTotalPrice();
  const hasDesk = cartHasDesk(items);
  const shipping = calculateShipping(items, total);
  const finalTotal = total + shipping;

  // Ligt er een wasmachinekast in de wagen, dan geldt de levertijd van de kast en niet "morgen geleverd".
  const heeftKast = items.some(item => !!item.product.kast || !!item.product.onderdeel);

  // Get tomorrow's date
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDate = tomorrow.toLocaleDateString(locale === 'sv' ? 'sv-SE' : 'nl-NL', { 
    day: 'numeric', 
    month: 'long' 
  });

  const handleCheckout = () => {
    if (items.length === 0) return;
    
    // Track InitiateCheckout
    if (hasMarketingConsent && items.length > 0) {
      const { content_ids, contents, value, num_items } = cartItemsToMetaPixel(items);
      
      if (typeof window !== 'undefined' && window.fbq) {
        window.fbq('track', 'InitiateCheckout', {
          content_type: 'product',
          content_ids,
          contents,
          value,
          currency: 'EUR',
          num_items,
        });
      }
      
      trackInitiateCheckout({
        content_type: 'product',
        content_ids,
        contents,
        value,
        currency: 'EUR',
        num_items,
      });
    }

    // Push GTM begin_checkout event
    const gtmItems = items.map(item => ({
      item_id: item.product.id?.toString() || item.product.handle || '',
      item_name: item.product.name || item.product.handle || 'Product',
      item_category: item.product.category || 'Product',
      price: parseFloat(item.product.price?.toString() || '0'),
      quantity: item.quantity || 1,
    }));

    pushBeginCheckout(
      'EUR',
      finalTotal,
      gtmItems
    );
    
    // Close cart drawer and navigate to checkout page
    toggleCart();
    window.location.href = '/checkout';
  };

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-60" onClose={toggleCart}>
        {/* De overgangen staan in globals.css ("Winkelwagen: in- en uitschuiven"). */}
        <Transition.Child
          as={Fragment}
          enter="wagen-waas-in"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="wagen-waas-uit"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-white/20 backdrop-blur-sm" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-0 flex items-center justify-center md:inset-y-0 md:right-0 md:left-auto md:justify-end md:items-stretch md:pl-10">
              <Transition.Child
                as={Fragment}
                enter="wagen-in"
                enterFrom="wagen-buiten"
                enterTo="wagen-binnen"
                leave="wagen-uit"
                leaveFrom="wagen-binnen"
                leaveTo="wagen-buiten"
              >
                <Dialog.Panel className="pointer-events-auto w-full max-w-md m-4 md:mx-0 md:mr-4 md:my-4">
                  <div 
                    className="flex flex-col backdrop-blur-xl shadow-xl rounded-3xl md:h-full h-[600px] border border-white/20 bg-white/80"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between p-4 rounded-t-3xl">
                      <Dialog.Title className="text-lg font-medium text-gray-900">
                        {t('cart.title')}
                      </Dialog.Title>
                      <div className="ml-3 flex h-7 items-center">
                        <button
                          type="button"
                          className="relative -m-2 p-2 text-gray-900 hover:text-gray-900"
                          onClick={toggleCart}
                        >
                          <span className="absolute -inset-0.5" />
                          <span className="sr-only">{t('common.close')}</span>
                          <X className="h-6 w-6" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Cart Items */}
                    <div className="flex-1 overflow-y-auto p-4">
                      {items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-gray-900">
                          <ShoppingBag className="h-12 w-12 mb-4 text-gray-900" />
                          <p className="text-lg text-gray-900">{t('cart.empty')}</p>
                          <p className="text-sm text-gray-900">{t('cart.emptyMessage')}</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {items.map((item) => (
                            <div key={item.product.id} className="flex items-center space-x-4 bg-white/50 backdrop-blur-sm p-4 rounded-lg border border-gray-200">
                              <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md">
                                <Image
                                  src={typeof item.product.image === 'string' ? item.product.image : (item.product.image as any)?.url || '/wasplek-icon-180.png'}
                                  alt={item.product.name}
                                  fill
                                  className="object-cover"
                                />
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-medium text-gray-900 line-clamp-2">
                                  {item.product.name}
                                </h4>
                                {(item.product.kast || item.product.onderdeel) && keuzeTekst((item.product as any).selectedOptions) && (
                                  <p className="text-xs text-gray-900">{keuzeTekst((item.product as any).selectedOptions)}</p>
                                )}
                                <p className="text-sm text-gray-900">
                                  €{item.product.price.toFixed(2)}
                                </p>
                              </div>

                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                  className="p-1 text-gray-900 hover:text-gray-900"
                                  disabled={item.quantity <= 1}
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <span className="text-sm font-medium w-8 text-center text-gray-900">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                  className="p-1 text-gray-900 hover:text-gray-900"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>

                              <button
                                onClick={() => removeItem(item.product.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    {items.length > 0 && (
                      <div className="bg-white/50 backdrop-blur-sm p-4 rounded-b-3xl border-t border-gray-200">
                        <div className="space-y-2 text-sm text-gray-900">
                          <div className="flex justify-between">
                            <span>{t('cart.subtotal')}:</span>
                            <span>€{total.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>{t('cart.shipping')}:</span>
                            <div className="text-right">
                              {shipping === 0 ? (
                                <div className="flex items-center gap-1 text-xs text-gray-900">
                                  <Truck className="w-3 h-3 flex-shrink-0" style={{ color: '#16a34a' }} />
                                  <div>
                                    <strong>{t('cart.shippingFree')}!</strong> {heeftKast ? `Levertijd ${KAST_VAST.levertijd}` : t('cart.deliveryDate').replace('{{date}}', tomorrowDate)}
                                  </div>
                                </div>
                              ) : (
                                <div>
                                  <span className="text-gray-900">€{shipping.toFixed(2)}</span>
                                  <div className="flex items-center gap-1 text-xs text-gray-900 mt-1">
                                    <Truck className="w-3 h-3 flex-shrink-0" />
                                    <span>{heeftKast ? `Levertijd ${KAST_VAST.levertijd}` : t('cart.deliveryDate').replace('{{date}}', tomorrowDate)}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex justify-between font-semibold text-base border-t border-gray-200 pt-2">
                            <span>{t('cart.total')}:</span>
                            <span>€{finalTotal.toFixed(2)}</span>
                          </div>
                        </div>

                        <div className="mt-4">
                          <button
                            onClick={handleCheckout}
                            type="button"
                            data-testid="checkout-button"
                            aria-label={t('cart.checkout')}
                            className="group w-full text-white px-4 py-3 rounded-full font-semibold text-center flex items-center justify-center gap-2 relative overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-lg active:scale-[0.98]"
                            style={{ backgroundColor: '#292f3e' }}
                          >
                            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-in-out" />
                            <span className="relative flex items-center gap-2">
                              {t('cart.checkout')}
                              <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                              </svg>
                            </span>
                          </button>
                          <button
                            onClick={clearCart}
                            className="w-full bg-gray-200 text-gray-900 px-4 py-2 rounded-full hover:bg-gray-300 transition-colors mt-2"
                          >
                            {t('cart.clearCart')}
                          </button>
                        </div>

                        <div className="mt-4 flex items-center justify-center gap-2">
                          <img src="/trustpilot-logo-zwart.png" alt="Trustpilot" width={485} height={120} className="h-5 w-auto" />
                        </div>

                        {shipping > 0 && !hasDesk && (
                          <p className="text-xs text-gray-900 mt-2 text-center">
                            {t('cart.addMore').replace('{{amount}}', (FREE_SHIPPING_THRESHOLD - total).toFixed(2))}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}