'use client';

import { useEffect } from 'react';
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

      console.log('Microsoft Clarity loaded');
    }
  }, [consent?.statistics, pathname]);

  // Clear Clarity if consent is withdrawn
  useEffect(() => {
    if (!consent?.statistics && typeof window !== 'undefined' && window.clarity) {
      // Stop Clarity tracking
      try {
        window.clarity('stop');
        console.log('Microsoft Clarity stopped');
      } catch (error) {
        console.warn('Error stopping Microsoft Clarity:', error);
      }
    }
  }, [consent?.statistics]);

  return null;
}
