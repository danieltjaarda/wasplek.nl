'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useCookieConsent } from '@/contexts/CookieConsentContext';

declare global {
  interface Window {
    clarity: any;
  }
}

export default function MicrosoftClarity({ projectId }: { projectId: string }) {
  const { consent } = useCookieConsent();
  const pathname = usePathname();
  const laatsteSignaal = useRef('');

  // Geeft de keuze uit de cookiemelding door aan Clarity. Voor bezoekers uit de EU zet
  // Clarity alleen cookies, en volgt het een bezoek over meerdere pagina's, als de site
  // dit signaal stuurt; zonder signaal telt elke pagina als een los bezoek.
  const meldToestemming = (statistiek: boolean, marketing: boolean) => {
    if (typeof window === 'undefined' || !window.clarity) return;
    const signaal = `${statistiek}/${marketing}`;
    if (laatsteSignaal.current === signaal) return;
    laatsteSignaal.current = signaal;
    try {
      window.clarity('consentv2', {
        ad_Storage: statistiek && marketing ? 'granted' : 'denied',
        analytics_Storage: statistiek ? 'granted' : 'denied',
      });
    } catch (error) {
      console.warn('Error sending consent to Microsoft Clarity:', error);
    }
  };

  useEffect(() => {
    // Don't load Clarity on checkout pages to avoid Shopify conflicts
    const isCheckoutPage = pathname?.includes('/checkout') || 
                          (typeof window !== 'undefined' && window.location.href.includes('checkout'));
    
    if (consent?.statistics && typeof window !== 'undefined' && !isCheckoutPage) {
      // Check if Clarity is already loaded
      if (window.clarity) {
        return;
      }

      // Microsoft Clarity: de standaardcode, hier rechtstreeks uitgevoerd zodat het
      // project-id van deze winkel (NEXT_PUBLIC_CLARITY_ID) echt wordt meegegeven.
      // Als tekst in een <script> bestond de naam projectId daar niet en laadde Clarity nooit.
      window.clarity = function () {
        // eslint-disable-next-line prefer-rest-params
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(projectId);
      document.head.appendChild(script);
      meldToestemming(true, !!consent?.marketing);

      console.log('Microsoft Clarity loaded');
    }
  }, [consent?.statistics, pathname]);

  // Verandert de keuze terwijl Clarity al draait, dan gaat de nieuwe keuze erheen.
  // Is de toestemming voor statistiek ingetrokken, dan wist Clarity zijn cookies en stopt het.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.clarity) return;
    meldToestemming(!!consent?.statistics, !!consent?.marketing);
    if (!consent?.statistics) {
      try {
        window.clarity('stop');
        console.log('Microsoft Clarity stopped');
      } catch (error) {
        console.warn('Error stopping Microsoft Clarity:', error);
      }
    }
  }, [consent?.statistics, consent?.marketing]);

  return null;
}
