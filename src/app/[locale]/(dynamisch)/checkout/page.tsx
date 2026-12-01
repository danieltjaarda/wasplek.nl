'use client';

import { eersteBezorgdagKast } from '@/lib/kast';
import WasplekLogo from '@/components/WasplekLogo';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Truck, Lock, Loader2, ArrowLeft, ShieldCheck, CreditCard, Check, Tag, X } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { createStripeCheckout } from '@/services/checkoutService';
import { ShippingInfo } from '@/types';
import { calculateShipping, cartHasDesk } from '@/lib/shipping';
import { DEPOSIT_PERCENTAGE, MIN_DEPOSIT_AMOUNT, PaymentPlan, splitPayment } from '@/lib/paymentPlans';

// Betaalmethodes in de checkout. Alles loopt via Mollie; `mollie` is de naam van
// de methode daar, zodat we alleen tonen wat in het Mollie-account aanstaat.
const PAYMENT_OPTIONS = [
  { id: 'ideal', mollie: 'ideal', name: 'iDEAL', icon: '/payment-icons/ideal.svg' },
  { id: 'card', mollie: 'creditcard', name: 'Creditcard', icon: '/payment-icons/card.svg' },
  { id: 'bancontact', mollie: 'bancontact', name: 'Bancontact', icon: '/payment-icons/bancontact.svg' },
  { id: 'klarna', mollie: 'klarna', name: 'Klarna Achteraf Betalen', icon: '/payment-icons/klarna.svg' },
  { id: 'klarna_pay_in_3', mollie: 'klarna', name: 'Klarna in 3 delen (0% rente)', icon: '/payment-icons/klarna.svg' },
  { id: 'apple_pay', mollie: 'applepay', name: 'Apple Pay', icon: '/payment-icons/apple-pay.svg' },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, getTotalPrice, clearCart } = useCartStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<1 | 2>(1);
  const [shippingMethod, setShippingMethod] = useState<number>(0); // index in delivery dates list
  const [showAllDates, setShowAllDates] = useState(false);

  // Payment methods
  const [selectedMethod, setSelectedMethod] = useState<string>('ideal');
  // Betaalmoment: alles nu, aanbetaling + rest bij levering, of alles bij levering
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>('full');
  // Methodes die in Mollie aanstaan (null = nog niet bekend of niet op te halen).
  const [activeMollieMethods, setActiveMollieMethods] = useState<string[] | null>(null);
  const [canUseApplePay, setCanUseApplePay] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/payment-methods')
      .then(res => res.json())
      .then(data => {
        if (!cancelled && data?.success && Array.isArray(data.methods)) {
          setActiveMollieMethods(data.methods.map((m: { id: string }) => m.id));
        }
      })
      .catch(() => {});
    try {
      const aps = (window as any).ApplePaySession;
      setCanUseApplePay(!!aps && aps.canMakePayments());
    } catch {
      setCanUseApplePay(false);
    }
    return () => { cancelled = true; };
  }, []);

  // Apple Pay alleen als Mollie het aanbiedt én het apparaat het kan; de rest
  // tonen we ook als de lijst (nog) niet op te halen is.
  const paymentOptions = PAYMENT_OPTIONS.filter(option =>
    option.mollie === 'applepay'
      ? canUseApplePay && !!activeMollieMethods?.includes('applepay')
      : !activeMollieMethods || activeMollieMethods.includes(option.mollie)
  );

  useEffect(() => {
    if (selectedMethod && !paymentOptions.some(o => o.id === selectedMethod)) {
      setSelectedMethod(paymentOptions[0]?.id || '');
    }
  }, [selectedMethod, paymentOptions]);

  // Discount code
  const [discountCode, setDiscountCode] = useState('');
  const [discountLoading, setDiscountLoading] = useState(false);
  const [discountError, setDiscountError] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<{
    discountId: string;
    code: string;
    type: 'percentage' | 'fixed';
    value: number;
    discountAmount: number;
    description: string;
  } | null>(null);

  const [shippingInfo, setShippingInfo] = useState<ShippingInfo>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    zipCode: '',
    country: 'Nederland'
  });

  const subtotal = getTotalPrice();
  const hasDesk = cartHasDesk(items);
  const shipping = calculateShipping(items, subtotal);
  const discountAmount = appliedDiscount ? appliedDiscount.discountAmount : 0;
  // Prijzen zijn inclusief BTW — BTW eruit berekenen (niet erbij optellen)
  const tax = (subtotal + shipping - discountAmount) * 0.21 / 1.21;
  const total = subtotal + shipping - discountAmount;

  // Bedragen per betaalmoment (zelfde rekensom als de server)
  const depositSplit = splitPayment(total, 'deposit');
  const depositAvailable = depositSplit.dueNow >= MIN_DEPOSIT_AMOUNT;
  const { dueNow, dueOnDelivery } = splitPayment(total, paymentPlan);
  const paysOnline = paymentPlan !== 'on_delivery';

  // Zakt het totaal (bijv. door een kortingscode) onder de grens voor een
  // aanbetaling, val dan terug op alles nu betalen.
  useEffect(() => {
    if (paymentPlan === 'deposit' && !depositAvailable) {
      setPaymentPlan('full');
    }
  }, [paymentPlan, depositAvailable]);

  const choosePaymentPlan = (plan: PaymentPlan) => {
    setPaymentPlan(plan);
    setError('');
  };

  const handleApplyDiscount = async () => {
    if (!discountCode.trim()) {
      setDiscountError('Voer een kortingscode in');
      return;
    }
    setDiscountLoading(true);
    setDiscountError('');
    try {
      const res = await fetch('/api/discount-codes/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: discountCode.trim(), subtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedDiscount({
          discountId: data.discountId,
          code: data.code,
          type: data.type,
          value: data.value,
          discountAmount: data.discountAmount,
          description: data.description,
        });
        setDiscountError('');
        setDiscountCode('');
      } else {
        setDiscountError(data.error || 'Ongeldige kortingscode');
      }
    } catch {
      setDiscountError('Er ging iets mis. Probeer het opnieuw.');
    } finally {
      setDiscountLoading(false);
    }
  };

  const handleRemoveDiscount = () => {
    setAppliedDiscount(null);
    setDiscountCode('');
    setDiscountError('');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    
    setError('');

    if (paysOnline && !selectedMethod) {
      setError('Selecteer een betaalmethode');
      return;
    }

    setIsProcessing(true);

    try {
      const result = await createStripeCheckout(
        items,
        shippingInfo,
        paysOnline ? selectedMethod : undefined,
        appliedDiscount?.discountId,
        paymentPlan
      );

      if (result.success && result.checkoutUrl) {
        // Track AddPaymentInfo event
        if (typeof window !== 'undefined' && window.fbq) {
          window.fbq('track', 'AddPaymentInfo', {
            content_type: 'product',
            content_ids: items.map(i => i.product.id),
            value: total,
            currency: 'EUR',
            payment_method: paysOnline ? selectedMethod : 'on_delivery',
          });
        }
        // Bij online betalen blijft de winkelwagen staan tot de betaling binnen is
        // (de bevestigingspagina leegt hem), zodat de klant na een afgebroken
        // betaling meteen opnieuw kan afrekenen.
        if (!paysOnline) clearCart();
        window.location.href = result.checkoutUrl;
        return;
      }

      setError(result.error || 'Er ging iets mis bij het aanmaken van de betaling.');
    } catch (err: any) {
      setError(err.message || 'Er ging iets mis. Probeer het opnieuw.');
    } finally {
      setIsProcessing(false);
    }
  };

  const hideChrome = `
    body { background-color: #ececec !important; }
    header, [class*="Header"], nav[class], banner, [role="banner"] { display: none !important; visibility: hidden !important; height: 0 !important; overflow: hidden !important; }
    footer, [class*="Footer"], [class*="contentinfo"] { display: none !important; }
    main { padding-top: 0 !important; margin-top: 0 !important; }
    div[class*="fixed"][class*="top-0"],
    div[class*="fixed"][class*="z-40"],
    div[class*="fixed"][class*="z-50"],
    div[class*="fixed"][class*="bottom-6"],
    button[class*="fixed"] { display: none !important; visibility: hidden !important; }
  `;

  if (items.length === 0) {
    return (
      <>
      <style>{hideChrome}</style>
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#ececec' }}>
        <div className="text-center px-4">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Je winkelwagen is leeg
          </h1>
          <p className="text-gray-900 mb-8">
            Voeg eerst producten toe aan je winkelwagen
          </p>
          <button
            onClick={() => router.push('/wasmachinekasten')}
            className="bg-black text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-colors"
          >
            Ga Winkelen
          </button>
        </div>
      </div>
      </>
    );
  }

  return (
    <>
    <style>{hideChrome}</style>
    <div className="min-h-screen" style={{ backgroundColor: '#ececec' }}>
      <div className="max-w-6xl mx-auto px-4 py-6 md:py-10">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <WasplekLogo className="text-2xl" />
        </div>

        {/* Progress Bar */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => setStep(1)}
              className="flex items-center gap-2"
            >
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                step >= 1 ? 'bg-black text-white' : 'bg-gray-300 text-gray-900'
              }`}>
                {step > 1 ? <Check className="w-4 h-4" /> : '1'}
              </div>
              <span className={`text-sm font-semibold hidden sm:block ${step >= 1 ? 'text-black' : 'text-gray-900'}`}>Verzending</span>
            </button>

            <div className="flex-1 mx-4 h-1 rounded-full bg-gray-200 overflow-hidden">
              <div 
                className="h-full bg-black rounded-full transition-all duration-500 ease-out"
                style={{ width: step >= 2 ? '100%' : '50%' }}
              />
            </div>

            <div className="flex items-center gap-2">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                step >= 2 ? 'bg-black text-white' : 'bg-gray-300 text-gray-900'
              }`}>
                2
              </div>
              <span className={`text-sm font-semibold hidden sm:block ${step >= 2 ? 'text-black' : 'text-gray-900'}`}>Betalen</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* ==================== LEFT: FORM ==================== */}
          <div className="lg:col-span-3">
            <form onSubmit={handlePlaceOrder}>
              {/* Step 1: Shipping Info */}
              <div className={step === 1 ? 'block' : 'hidden'}>
              <div className="bg-white rounded-3xl p-6 mb-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-sm font-bold">1</div>
                  <h2 className="text-lg font-bold text-gray-900">Verzendgegevens</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1.5">Voornaam *</label>
                    <input
                      type="text"
                      required
                      value={shippingInfo.firstName}
                      onChange={(e) => setShippingInfo({...shippingInfo, firstName: e.target.value})}
                      className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="John"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1.5">Achternaam *</label>
                    <input
                      type="text"
                      required
                      value={shippingInfo.lastName}
                      onChange={(e) => setShippingInfo({...shippingInfo, lastName: e.target.value})}
                      className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="Doe"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-1.5">E-mailadres *</label>
                  <input
                    type="email"
                    required
                    value={shippingInfo.email}
                    onChange={(e) => setShippingInfo({...shippingInfo, email: e.target.value})}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                    placeholder="john@voorbeeld.nl"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-1.5">Telefoonnummer *</label>
                  <input
                    type="tel"
                    required
                    value={shippingInfo.phone}
                    onChange={(e) => setShippingInfo({...shippingInfo, phone: e.target.value})}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                    placeholder="06 12345678"
                  />
                  <p className="mt-1 text-xs text-gray-900">Nodig voor de bezorging (de vervoerder neemt contact op bij levering).</p>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-900 mb-1.5">Adres *</label>
                  <input
                    type="text"
                    required
                    value={shippingInfo.address}
                    onChange={(e) => setShippingInfo({...shippingInfo, address: e.target.value})}
                    className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                    placeholder="Dorpsstraat 1"
                  />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1.5">Postcode *</label>
                    <input
                      type="text"
                      required
                      value={shippingInfo.zipCode}
                      onChange={(e) => setShippingInfo({...shippingInfo, zipCode: e.target.value})}
                      className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="1234 AB"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-1.5">Stad *</label>
                    <input
                      type="text"
                      required
                      value={shippingInfo.city}
                      onChange={(e) => setShippingInfo({...shippingInfo, city: e.target.value})}
                      className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
                      placeholder="Amsterdam"
                    />
                  </div>
                  <div className="col-span-2 md:col-span-1">
                    <label className="block text-sm font-medium text-gray-900 mb-1.5">Land *</label>
                    <select
                      value={shippingInfo.country}
                      onChange={(e) => setShippingInfo({...shippingInfo, country: e.target.value})}
                      className="w-full border border-gray-300 rounded-2xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm bg-white"
                    >
                      <option value="Nederland">Nederland</option>
                      <option value="België">België</option>
                      <option value="Duitsland">Duitsland</option>
                      <option value="Zweden">Zweden</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Shipping Method Widget - only shows when all fields are filled */}
              {shippingInfo.firstName && shippingInfo.lastName && shippingInfo.email && shippingInfo.phone && shippingInfo.address && shippingInfo.zipCode && shippingInfo.city && (
                <div className="bg-white rounded-3xl p-6 mb-6" style={{ animation: 'slideDown 0.3s ease-out' }}>
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <Truck className="w-5 h-5 text-black" />
                      <h2 className="text-lg font-bold text-gray-900">Leveringsdatum</h2>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {(() => {
                      // Generate 7 delivery days starting tomorrow, skipping Sundays.
                      // Met een wasmachinekast in de bestelling begint de lijst pas na de levertijd van de kast.
                      const deliveryDates: Date[] = [];
                      const heeftKast = items.some(item => !!item.product.kast || !!item.product.onderdeel);
                      const cursor = heeftKast ? eersteBezorgdagKast() : new Date();
                      if (!heeftKast) cursor.setDate(cursor.getDate() + 1);
                      while (deliveryDates.length < 7) {
                        if (cursor.getDay() !== 0) { // 0 = zondag
                          deliveryDates.push(new Date(cursor));
                        }
                        cursor.setDate(cursor.getDate() + 1);
                      }

                      const formatDate = (d: Date) => d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
                      const visibleDates = showAllDates ? deliveryDates : deliveryDates.slice(0, 2);

                      return (
                        <>
                          {visibleDates.map((date, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => setShippingMethod(index)}
                              className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                                shippingMethod === index
                                  ? 'border-black bg-gray-50'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              {shippingMethod === index ? (
                                <div className="w-5 h-5 rounded-full bg-black flex items-center justify-center flex-shrink-0">
                                  <Check className="w-3 h-3 text-white" />
                                </div>
                              ) : (
                                <div className="w-5 h-5 rounded-full border-2 border-gray-300 flex-shrink-0" />
                              )}
                              <div className="flex-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-semibold text-gray-900">
                                    {formatDate(date)}
                                  </span>
                                  {hasDesk ? (
                                    <span className="text-sm font-bold text-green-600">+€{Math.floor(shipping)}</span>
                                  ) : (
                                    <span className="text-sm font-bold text-green-600">Gratis</span>
                                  )}
                                </div>
                                <span className="text-xs text-gray-900">
                                  {hasDesk
                                    ? 'Transport per Rhenus Logistics — bezorging tussen 09:00 - 17:00'
                                    : 'Bezorging tussen 09:00 - 23:00'}
                                </span>
                              </div>
                            </button>
                          ))}

                          {/* Meer / Minder knop */}
                          <button
                            type="button"
                            onClick={() => setShowAllDates(prev => !prev)}
                            className="w-full flex items-center justify-center gap-2 py-2.5 text-sm font-medium text-gray-900 hover:text-black transition-colors border border-gray-200 rounded-2xl hover:border-gray-300"
                          >
                            {showAllDates ? (
                              <>
                                Minder datums
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                              </>
                            ) : (
                              <>
                                Meer datums
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                              </>
                            )}
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Continue button */}
              <button
                type="button"
                onClick={() => {
                  // Validate shipping fields
                  if (!shippingInfo.firstName || !shippingInfo.lastName || !shippingInfo.email || !shippingInfo.phone || !shippingInfo.address || !shippingInfo.zipCode || !shippingInfo.city) {
                    setError('Vul alle verzendgegevens in (inclusief telefoonnummer)');
                    return;
                  }
                  setError('');
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full bg-black text-white px-6 py-4 rounded-full font-bold text-base hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
              >
                Doorgaan naar betaling
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
              </div>

              {/* Step 2: Betaalmoment + Payment Method Selection */}
              <div className={step === 2 ? 'block' : 'hidden'}>
              <div className="bg-white rounded-3xl p-6 mb-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-sm font-bold">2</div>
                  <h2 className="text-lg font-bold text-gray-900">Wanneer wil je betalen?</h2>
                </div>

                <div className="space-y-3">
                  {([
                    {
                      id: 'full',
                      title: 'Nu alles betalen',
                      detail: `Je betaalt nu €${total.toFixed(2)}`,
                      available: true,
                    },
                    {
                      id: 'deposit',
                      title: `Aanbetaling van ${DEPOSIT_PERCENTAGE}%, de rest bij levering`,
                      detail: `Nu €${depositSplit.dueNow.toFixed(2)}, bij levering €${depositSplit.dueOnDelivery.toFixed(2)}`,
                      available: depositAvailable,
                    },
                    {
                      id: 'on_delivery',
                      title: 'Betalen bij levering',
                      detail: `Je betaalt €${total.toFixed(2)} bij levering`,
                      available: true,
                    },
                  ] as { id: PaymentPlan; title: string; detail: string; available: boolean }[])
                    .filter((plan) => plan.available)
                    .map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => choosePaymentPlan(plan.id)}
                      aria-pressed={paymentPlan === plan.id}
                      className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all text-left ${
                        paymentPlan === plan.id
                          ? 'border-black bg-gray-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {paymentPlan === plan.id ? (
                        <div className="w-5 h-5 rounded-full bg-black flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-gray-300 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <span className="block text-sm font-semibold text-gray-900">{plan.title}</span>
                        <span className="block text-xs text-gray-900">{plan.detail}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {paysOnline && (
              <div className="bg-white rounded-3xl p-6 mb-6">
                <div className="flex items-center gap-3 mb-6">
                  <CreditCard className="w-5 h-5 text-black" />
                  <h2 className="text-lg font-bold text-gray-900">
                    {paymentPlan === 'deposit' ? 'Betaalmethode voor de aanbetaling' : 'Betaalmethode'}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {paymentOptions.map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setSelectedMethod(method.id)}
                      className={`relative flex items-center gap-3 p-4 rounded-xl border-2 transition-all text-left ${
                        selectedMethod === method.id
                          ? 'border-black bg-gray-50 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      {/* Checkmark */}
                      {selectedMethod === method.id && (
                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-black flex items-center justify-center">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}

                      {/* Method icon */}
                      <div className="w-16 h-16 flex-shrink-0 flex items-center justify-center">
                        <img
                          src={method.icon}
                          alt={method.name}
                          className="w-14 h-14 object-contain rounded"
                        />
                      </div>

                      {/* Method name */}
                      <span className={`text-sm font-medium ${
                        selectedMethod === method.id ? 'text-black' : 'text-gray-900'
                      }`}>
                        {method.name}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex items-start gap-2 text-xs text-gray-900">
                  <ShieldCheck className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>Alle betalingen worden veilig verwerkt. Je gegevens zijn altijd beschermd.</span>
                </div>
              </div>
              )}

              {/* Error */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6">
                  <p className="text-red-700 text-sm font-medium">{error}</p>
                </div>
              )}

              {/* Back + Submit */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setStep(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  className="px-6 py-4 rounded-full font-bold text-sm border border-gray-300 text-gray-900 hover:bg-gray-100 transition-colors flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Terug
                </button>
                <button
                  type="submit"
                  disabled={isProcessing || (paysOnline && !selectedMethod)}
                  className="flex-1 bg-black text-white px-6 py-4 rounded-full font-bold text-base hover:bg-gray-800 transition-colors flex items-center justify-center gap-3 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Bezig met verwerken...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      {paymentPlan === 'on_delivery'
                        ? 'Bestelling plaatsen'
                        : paymentPlan === 'deposit'
                          ? `Aanbetaling betalen €${dueNow.toFixed(2)}`
                          : `Afrekenen €${total.toFixed(2)}`}
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-gray-900 text-center mt-3">
                {!paysOnline
                  ? `Je betaalt nu niets. Het hele bedrag van €${total.toFixed(2)} betaal je bij levering.`
                  : selectedMethod
                  ? `Je wordt doorgestuurd naar ${
                      selectedMethod === 'ideal' ? 'iDEAL' :
                      selectedMethod === 'card' ? 'de creditcard betaalpagina' :
                      selectedMethod === 'bancontact' ? 'Bancontact' :
                      selectedMethod === 'klarna' ? 'Klarna' :
                      selectedMethod === 'klarna_pay_in_3' ? 'Klarna' :
                      selectedMethod === 'apple_pay' ? 'Apple Pay' : 'de betaalpagina'
                    } om veilig te betalen`
                  : 'Selecteer een betaalmethode om door te gaan'
                }
              </p>
              </div>
            </form>
          </div>

          {/* ==================== RIGHT: ORDER SUMMARY ==================== */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl p-6 sticky top-24">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Besteloverzicht</h3>
              
              <div className="space-y-4 mb-4">
                {items.map((item) => (
                  <div key={item.product.id} className="flex items-center gap-3">
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                      <Image
                        src={typeof item.product.image === 'string' ? item.product.image : (item.product.image as any)?.url || '/wasplek-icon-180.png'}
                        alt={item.product.name}
                        fill
                        className="object-cover"
                      />
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-gray-700 text-white text-xs rounded-full flex items-center justify-center font-medium">
                        {item.quantity}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 line-clamp-1">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-gray-900">
                        {item.quantity}× €{item.product.price.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-sm font-semibold text-gray-900">
                      €{(item.product.price * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Discount Code Input */}
              <div className="border-t border-gray-100 pt-4 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <Tag className="w-4 h-4 text-gray-900" />
                  <span className="text-sm font-medium text-gray-900">Kortingscode</span>
                </div>
                {appliedDiscount ? (
                  <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-600" />
                      <span className="text-sm font-semibold text-green-700">{appliedDiscount.code}</span>
                      <span className="text-xs text-green-600">({appliedDiscount.description})</span>
                    </div>
                    <button
                      onClick={handleRemoveDiscount}
                      className="text-gray-900 hover:text-red-500 transition-colors p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={discountCode}
                      onChange={(e) => { setDiscountCode(e.target.value.toUpperCase()); setDiscountError(''); }}
                      onKeyDown={(e) => e.key === 'Enter' && handleApplyDiscount()}
                      placeholder="Voer code in"
                      className="flex-1 border border-gray-300 rounded-full px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent uppercase"
                    />
                    <button
                      onClick={handleApplyDiscount}
                      disabled={discountLoading}
                      className="bg-black text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-gray-800 transition-colors disabled:bg-gray-400"
                    >
                      {discountLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        'Toepassen'
                      )}
                    </button>
                  </div>
                )}
                {discountError && (
                  <p className="text-red-500 text-xs mt-1.5">{discountError}</p>
                )}
              </div>

              <div className="border-t border-gray-100 pt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-900">Subtotaal</span>
                  <span className="text-gray-900">€{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-900">Verzending</span>
                  <span className="text-gray-900">
                    {shipping === 0 ? (
                      <span className="text-green-600 font-medium">Gratis</span>
                    ) : (
                      `€${shipping.toFixed(2)}`
                    )}
                  </span>
                </div>
                {appliedDiscount && (
                  <div className="flex justify-between text-green-600">
                    <span>Korting ({appliedDiscount.description})</span>
                    <span className="font-medium">-€{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-900">Waarvan BTW (21%)</span>
                  <span className="text-gray-900">€{tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-base border-t border-gray-100 pt-3 mt-3">
                  <span>Totaal <span className="text-xs font-normal text-gray-900">(incl. BTW)</span></span>
                  <span>€{total.toFixed(2)}</span>
                </div>
                {paymentPlan !== 'full' && (
                  <div className="border-t border-gray-100 pt-3 mt-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-900">Nu te betalen</span>
                      <span className="text-gray-900 font-medium">€{dueNow.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-900">Bij levering te betalen</span>
                      <span className="text-gray-900 font-medium">€{dueOnDelivery.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-center gap-2 py-3 border-t border-gray-100">
                <img src="/trustpilot-logo-zwart.png" alt="Trustpilot" width={485} height={120} className="h-5 w-auto" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
