'use client';

import Link from 'next/link';
import WasplekLogo, { WasplekMark } from '@/components/WasplekLogo';
import Image from 'next/image';
import { useState } from 'react';
import { X, Phone, MessageCircle } from 'lucide-react';
import { Translations, Locale, useTranslation } from '@/lib/i18n-shared';
import { SITE } from '@/lib/site';

interface FooterProps {
  translations: Translations;
  locale: Locale;
}

export default function Footer({ translations, locale }: FooterProps) {
  const { t } = useTranslation(translations);
  const [showContactPopup, setShowContactPopup] = useState(false);
  const [contactPopupRendered, setContactPopupRendered] = useState(false);

  const openContactPopup = () => {
    setContactPopupRendered(true);
    setTimeout(() => setShowContactPopup(true), 10);
  };
  const closeContactPopup = () => {
    setShowContactPopup(false);
    setTimeout(() => setContactPopupRendered(false), 300);
  };

  return (
    <>
    <footer className="py-8 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: '#f6f7f5' }}>
      <div className="max-w-7xl mx-auto bg-[#2d2d2d] rounded-3xl border border-gray-700 px-4 sm:px-6 lg:px-8 py-12 relative">
        {/* Logo op de bovenste rand */}
        <div className="absolute left-1/2 top-0 transform -translate-x-1/2 -translate-y-1/2 z-10">
          <WasplekMark variant="licht" className="h-16 w-16 shadow-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          {/* Topproducten */}
          <div>
            <div className="mb-6">
              <WasplekLogo variant="licht" className="text-3xl" />
            </div>
            <h3 className="text-lg font-medium mb-6 text-white">{t('footer.topProducts.title')}</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/products/wasmachinekast-dubbel-2-0" className="text-white hover:underline transition-colors text-sm">
                  Wasmachinekast Dubbel 2.0
                </Link>
              </li>
              <li>
                <Link href="/products/wasmachinekast-dubbel-4-0" className="text-white hover:underline transition-colors text-sm">
                  Wasmachinekast Dubbel 4.0
                </Link>
              </li>
              <li>
                <Link href="/products/wasmachinekast-stapel-1-0" className="text-white hover:underline transition-colors text-sm">
                  Wasmachinekast Stapel 1.0
                </Link>
              </li>
              <li>
                <Link href="/products/wasmachinekast-enkel-4-0" className="text-white hover:underline transition-colors text-sm">
                  Wasmachinekast Enkel 4.0
                </Link>
              </li>
            </ul>
          </div>

          {/* Shop */}
          <div>
            <h3 className="text-lg font-medium mb-6 text-white">{t('footer.shop.title')}</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/wasmachinekasten" className="text-white hover:underline transition-colors text-sm">
                  Alle wasmachinekasten
                </Link>
              </li>
              <li>
                <Link href="/wasmachine-droger-kast" className="text-white hover:underline transition-colors text-sm">
                  Kast voor wasmachine en droger
                </Link>
              </li>
              <li>
                <Link href="/wasmachinekasten/dubbel" className="text-white hover:underline transition-colors text-sm">
                  Dubbele wasmachinekast
                </Link>
              </li>
              <li>
                <Link href="/wasmachinekasten/stapel" className="text-white hover:underline transition-colors text-sm">
                  Wasmachine en droger op elkaar
                </Link>
              </li>
              <li>
                <Link href="/wasmachinekasten/enkel" className="text-white hover:underline transition-colors text-sm">
                  Kast voor één machine
                </Link>
              </li>
              <li>
                <Link href="/wasmachine-verhoger" className="text-white hover:underline transition-colors text-sm">
                  Wasmachine verhoger
                </Link>
              </li>
              <li>
                <Link href="/samenstellen" className="text-white hover:underline transition-colors text-sm">
                  Zelf samenstellen
                </Link>
              </li>
            </ul>
          </div>

          {/* Hulp */}
          <div>
            <h3 className="text-lg font-medium mb-6 text-white">{t('footer.help.title')}</h3>
            <ul className="space-y-3">
              {[
                ['/contact', 'Contact'],
                ['/advies', 'Advies voor je wasruimte'],
                ['/verzending', 'Verzending en levering'],
                ['/retourneren', 'Retourneren'],
              ].map(([href, naam]) => (
                <li key={href}>
                  <Link href={href} className="text-white hover:underline transition-colors text-sm">{naam}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Over de winkel */}
          <div>
            <h3 className="text-lg font-medium mb-6 text-white">{SITE.naam}</h3>
            <ul className="space-y-3">
              {[
                ['/over-ons', 'Over ons'],
                ['/zakelijk', 'Zakelijk bestellen'],
              ].map(([href, naam]) => (
                <li key={href}>
                  <Link href={href} className="text-white hover:underline transition-colors text-sm">{naam}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact met ons */}
          <div>
            <h3 className="text-lg font-medium mb-6 text-white">{t('footer.contact.title')}</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center">
                <span className="text-white">📍</span>
                <span className="ml-2 text-white">Brandemeer 4a, 8501TV Joure</span>
              </div>
              <button onClick={openContactPopup} className="flex items-center hover:text-white transition-colors cursor-pointer group">
                <span className="text-white">📞</span>
                <span className="ml-2 text-white group-hover:text-white transition-colors underline underline-offset-2">{t('footer.contact.phone')}</span>
              </button>
              <div className="flex items-center">
                <span className="text-white">✉️</span>
                <a href={`mailto:${SITE.email}`} className="ml-2 text-white hover:underline transition-colors">{SITE.email}</a>
              </div>
              <div className="flex items-center">
                <span className="text-white">🕒</span>
                <span className="ml-2 text-white">{t('footer.contact.hours')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Onderste regel: bedrijfsgegevens, links en betaalmethoden */}
        <div className="border-t border-gray-600 mt-12 pt-8">
          <div className="flex flex-col lg:flex-row justify-between items-center">
            <div className="flex flex-wrap gap-6 text-sm text-white mb-4 lg:mb-0">
              <div className="flex flex-col gap-1">
                <span>© {new Date().getFullYear()} {SITE.bedrijf} h/o {SITE.naam}. Alle rechten voorbehouden.</span>
                <span>KvK: {SITE.kvk} - BTW: {SITE.btw}</span>
              </div>
              <Link href="/privacy" className="hover:text-white transition-colors">{t('footer.privacyPolicy')}</Link>
              <Link href="/algemene-voorwaarden" className="hover:text-white transition-colors">{t('footer.terms')}</Link>
              <Link href="/colofon" className="hover:text-white transition-colors">{t('footer.colophon')}</Link>
              <Link href="/herroepingsrecht" className="hover:text-white transition-colors">{t('footer.rightOfWithdrawal')}</Link>
            </div>

            {/* Payment Methods */}
            <div className="flex items-center space-x-2">
              <img src="/svg icons/paypal.svg" alt="PayPal" className="h-6 w-auto" />
              <img src="/svg icons/mastercard.svg" alt="Mastercard" className="h-6 w-auto" />
              <img src="/svg icons/visa.svg" alt="Visa" className="h-6 w-auto" />
              <img src="/svg icons/amex.svg" alt="American Express" className="h-6 w-auto" />
              <img src="/svg icons/klarna.svg" alt="Klarna" className="h-6 w-auto" />
              <img src="/svg icons/apple_pay.svg" alt="Apple Pay" className="h-6 w-auto" />
            </div>
          </div>
        </div>
      </div>
    </footer>

    {/* Contact Popup */}
    {contactPopupRendered && (
      <div
        className={`fixed inset-0 z-[70] flex items-center justify-center transition-opacity duration-300 ${
          showContactPopup ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={closeContactPopup} />
        <div className={`relative bg-white rounded-3xl shadow-2xl w-full max-w-sm mx-4 p-8 transition-all duration-300 ${
          showContactPopup ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'
        }`}>
          <button onClick={closeContactPopup} className="absolute top-4 right-4 text-gray-900 hover:opacity-70 transition-colors">
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-6 mx-auto">
            <Phone className="w-7 h-7 text-gray-900" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Neem contact op</h3>
          <p className="text-gray-900 text-sm text-center mb-6">Bel ons direct of chat via WhatsApp.</p>
          <div className="space-y-3">
            <a href="tel:+31850608618" className="w-full bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 px-6 rounded-full transition-colors duration-200 flex items-center justify-center gap-2">
              <Phone className="w-4 h-4" />
              085 060 8618
            </a>
            <button
              onClick={() => { window.open('https://wa.link/m8pwan', '_blank'); closeContactPopup(); }}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-full transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.485 3.488"/>
              </svg>
              WhatsApp
            </button>
          </div>
          <button onClick={closeContactPopup} className="w-full mt-3 text-sm text-gray-900 hover:opacity-70 transition-colors py-2">
            Annuleren
          </button>
        </div>
      </div>
    )}
    </>
  );
}

