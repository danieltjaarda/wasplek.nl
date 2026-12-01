'use client';

import { useEffect, useRef } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useMarketingConsent } from '@/contexts/CookieConsentContext';

interface TripleWhalePixelProps {
  pixelId?: string;
}

// Triple Whale Pixel script code (headless installation)
// Note: The backtick in the original code is escaped here
const TRIPLE_WHALE_SCRIPT = 'window.TriplePixelData={TripleName:"shaa16-zi.myshopify.com",ver:"2.17",plat:"SHOPIFY",isHeadless:true},function(W,H,A,L,E,_,B,N){function O(U,T,P,H,R){void 0===R&&(R=!1),H=new XMLHttpRequest,P?(H.open("POST",U,!0),H.setRequestHeader("Content-Type","text/plain")):H.open("GET",U,!0),H.send(JSON.stringify(P||{})),H.onreadystatechange=function(){4===H.readyState&&200===H.status?(R=H.responseText,U.includes("/first")?eval(R):P||(N[B]=R)):(299<H.status||H.status<200)&&T&&!R&&(R=!0,O(U,T-1,P))}}if(N=window,!N[H+"sn"]){N[H+"sn"]=1,L=function(){return Date.now().toString(36)+"_"+Math.random().toString(36)};try{A.setItem(H,1+(0|A.getItem(H)||0)),(E=JSON.parse(A.getItem(H+"U")||"[]")).push({u:location.href,r:document.referrer,t:Date.now(),id:L()}),A.setItem(H+"U",JSON.stringify(E))}catch(e){}var i,m,p;A.getItem("\\"!nC`")||(_=A,A=N,A[H]||(E=A[H]=function(t,e,a){return void 0===a&&(a=[]),"State"==t?E.s:(W=L(),(E._q=E._q||[]).push([W,t,e].concat(a)),W)},E.s="Installed",E._q=[],E.ch=W,B="configSecurityConfModel",N[B]=1,O("https://conf.config-security.com/model",5),i=L(),m=A[atob("c2NyZWVu")],_.setItem("di_pmt_wt",i),p={id:i,action:"profile",avatar:_.getItem("auth-security_rand_salt_"),time:m[atob("d2lkdGg=")]+":"+m[atob("aGVpZ2h0")],host:A.TriplePixelData.TripleName,plat:A.TriplePixelData.plat,url:window.location.href.slice(0,500),ref:document.referrer,ver:A.TriplePixelData.ver},O("https://api.config-security.com/event",5,p),O("https://api.config-security.com/first?host=shaa16-zi.myshopify.com&plat=SHOPIFY",5)))}}("","TriplePixel",localStorage);';

/**
 * Triple Whale Pixel Component - Headless Installation
 * 
 * Deze component handelt:
 * - Base pixel loading (headless installation)
 * - Automatic PageView tracking
 * 
 * Voor e-commerce events (AddToCart, Purchase, etc.) moet je handmatig
 * TriplePixel() events triggeren op de juiste momenten.
 */
export default function TripleWhalePixel({ pixelId }: TripleWhalePixelProps) {
  const hasMarketingConsent = useMarketingConsent();
  const pathname = usePathname();
  const lastTrackedPathnameRef = useRef<string | null>(null);

  // Track PageView on pathname changes
  useEffect(() => {
    if (hasMarketingConsent && pathname && typeof window !== 'undefined') {
      // Only track if pathname actually changed
      if (lastTrackedPathnameRef.current !== pathname) {
        // Wait for TriplePixel to be available
        const trackPageView = () => {
          if (typeof (window as any).TriplePixel === 'function') {
            try {
              // Triple Whale PageView tracking
              // Check if pixel is ready first
              const state = (window as any).TriplePixel('State');
              if (state === 'Ready') {
                (window as any).TriplePixel('PageView', {
                  url: window.location.href,
                  path: pathname,
                });
                console.log('🐋 Triple Whale - PageView tracked:', pathname);
                lastTrackedPathnameRef.current = pathname;
              } else {
                // Pixel not ready yet, retry
                setTimeout(trackPageView, 100);
              }
            } catch (error) {
              console.error('Error tracking Triple Whale PageView:', error);
            }
          } else {
            // Retry after a short delay
            setTimeout(trackPageView, 100);
          }
        };
        
        setTimeout(trackPageView, 500);
      }
    }
  }, [pathname, hasMarketingConsent]);

  // Don't load scripts if no consent
  if (!hasMarketingConsent) {
    return null;
  }

  return (
    <>
      {/* Triple Whale Pixel Script - Headless Installation */}
      <Script
        id="triple-whale-pixel"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `if (!window.TriplePixelScriptLoaded) {
/* >> TriplePixel :: start*/
${TRIPLE_WHALE_SCRIPT}
/* << TriplePixel :: end*/
window.TriplePixelScriptLoaded = true;
console.log('🐋 Triple Whale Pixel script loaded');
}`,
        }}
      />
    </>
  );
}

// TypeScript declaration for TriplePixel
declare global {
  interface Window {
    TriplePixel: (...args: any[]) => any;
    TriplePixelScriptLoaded?: boolean;
  }
}

