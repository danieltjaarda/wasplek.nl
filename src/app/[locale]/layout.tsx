import type { Metadata } from "next";
import { Montserrat, Playfair_Display } from "next/font/google";
import Script from "next/script";
import "../globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { CookieConsentProvider } from "@/contexts/CookieConsentContext";
import { StickyCartProvider } from "@/contexts/StickyCartContext";
import FotoLader from "@/components/FotoLader";
import JsonLd from "@/components/JsonLd";
import { SITE } from "@/lib/site";
import { organisatieSchema, paginaMeta, websiteSchema } from "@/lib/seo";
import SamenstelKaart from "@/components/SamenstelKaart";
import { getStorefrontProducts } from "@/lib/storefrontData";
import { vanafPrijzen } from "@/lib/kast";
import { notFound } from "next/navigation";
import { LOCALES, getTranslationsFor, isLocale } from "@/lib/i18n-server";
// import PerformanceOptimizer from "@/components/PerformanceOptimizer"; // Temporarily disabled
// import PerformanceMonitor from "@/components/PerformanceMonitor"; // Temporarily disabled
// Import dynamically loaded client components
import {
  Cart,
  FloatingWhatsApp,
  EmailPopup,
  CookieBanner,
  GoogleAnalytics,
  GoogleAds,
  MetaPixel,
  MicrosoftClarity
} from "@/components/ClientComponents";

const montserrat = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  // Niet vooraf laden: dit sierlettertype staat nergens bovenaan een pagina.
  preload: false,
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700", "800", "900"],
  style: ["normal", "italic"],
});

// De taal komt uit de route (zie next.config.js: het domein bepaalt nl of sv).
// Beide talen worden vooraf klaargezet.
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

type LocaleParams = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const translations = getTranslationsFor(locale);
  
  // Standaard voor de hele site. Elke pagina zet daar zijn eigen titel, omschrijving en
  // canonieke adres overheen (zie paginaMeta in src/lib/seo.ts); deze gelden voor de homepage.
  return {
    metadataBase: new URL(SITE.url),
    ...paginaMeta({ titel: translations.seo.title, titelCompleet: true, omschrijving: translations.seo.description, pad: '/' }),
    // Het canonieke adres hoort bij de pagina zelf; in de opmaak zou het voor alle pagina's gaan gelden.
    alternates: undefined,
    applicationName: SITE.naam,
    authors: [{ name: SITE.naam }],
    creator: SITE.naam,
    publisher: SITE.naam,
    formatDetection: { telephone: false },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    icons: {
      icon: '/wasplek-icon-96.png',
      shortcut: '/wasplek-icon-96.png',
      apple: '/wasplek-icon-180.png',
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
} & LocaleParams) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const translations = getTranslationsFor(locale);

  // Voor het uitklapmenu "Producten": de laagste prijs per serie. Lukt het ophalen niet, dan zonder prijzen.
  let menuVanaf: ReturnType<typeof vanafPrijzen> = {};
  try {
    menuVanaf = vanafPrijzen(await getStorefrontProducts());
  } catch {
    menuVanaf = {};
  }
  
  return (
    <html lang="nl">
      <head>
        {/* Google Consent Mode v2 - MUST be before any Google tags */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('consent', 'default', {
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'analytics_storage': 'denied',
                'functionality_storage': 'denied',
                'personalization_storage': 'denied',
                'security_storage': 'granted',
                'wait_for_update': 500
              });
            `,
          }}
        />
        
        {/* Google Tag Manager. Start pas als de pagina geladen is (of eerder, zodra de
            bezoeker iets doet), zodat de 300 kB aan meetscripts niet concurreert met
            de foto's en de pagina zelf. Gebeurtenissen die eerder in de dataLayer
            komen blijven staan en worden bij het starten alsnog verwerkt. */}
        {process.env.NEXT_PUBLIC_GTM_ID && (
              <script
                dangerouslySetInnerHTML={{
                  __html: `
                    (function(w,d,s,l,i){w[l]=w[l]||[];var started=false;
                    function start(){if(started)return;started=true;
                    w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
                    var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';
                    j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);}
                    function whenIdle(){(w.requestIdleCallback||function(cb){setTimeout(cb,200);})(start,{timeout:2500});}
                    if(d.readyState==='complete'){whenIdle();}else{w.addEventListener('load',whenIdle,{once:true});}
                    ['pointerdown','keydown','touchstart'].forEach(function(e){w.addEventListener(e,start,{once:true,passive:true});});
                    })(window,document,'script','dataLayer','${process.env.NEXT_PUBLIC_GTM_ID}');
                  `,
                }}
              />
        )}
        
        {/* Gestructureerde gegevens: wie de winkel is (zie src/lib/seo.ts) */}
        <JsonLd data={[organisatieSchema(), websiteSchema()]} />
      </head>
      <body
        className={`${montserrat.variable} ${playfair.variable} font-sans antialiased min-h-screen flex flex-col`}
      >
        {/* Google Tag Manager (noscript) */}
        {process.env.NEXT_PUBLIC_GTM_ID && (
          <noscript>
            <iframe 
              src={`https://www.googletagmanager.com/ns.html?id=${process.env.NEXT_PUBLIC_GTM_ID}`}
              height="0" 
              width="0" 
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}
        
        <CookieConsentProvider>
          <StickyCartProvider>
            {/* <PerformanceOptimizer /> */}
            {/* <PerformanceMonitor /> */}
            <Header translations={translations} locale={locale} vanaf={menuVanaf} samenstelKaart={<SamenstelKaart formaat="menu" className="h-full" />} />
          <main className="flex-1 pt-[96px] md:pt-[84px]" style={{ overflow: 'visible' }}>
            {children}
          </main>
          <Footer translations={translations} locale={locale} />
          <Cart translations={translations} locale={locale} />
          <FloatingWhatsApp />
          <FotoLader />
          {/* De pop-up met kortingscode werkt via Klaviyo; zonder sleutel blijft hij weg. */}
          {process.env.KLAVIYO_PRIVATE_API_KEY && process.env.KLAVIYO_NEWSLETTER_LIST_ID && <EmailPopup translations={translations} locale={locale} />}
          <CookieBanner translations={translations} locale={locale} />
          </StickyCartProvider>
          
          {/* Conditional Analytics Scripts */}
          {/* GTM is already loaded in <head> - no need for client-side component */}
          {process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && (
            <GoogleAnalytics measurementId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
          )}
          {/* Google Ads, Meta en Clarity laden alleen als de code voor deze winkel is ingesteld
              (NEXT_PUBLIC_GOOGLE_ADS_ID, NEXT_PUBLIC_META_PIXEL_ID, NEXT_PUBLIC_CLARITY_ID). */}
          {process.env.NEXT_PUBLIC_GOOGLE_ADS_ID && <GoogleAds conversionId={process.env.NEXT_PUBLIC_GOOGLE_ADS_ID} />}
          {process.env.NEXT_PUBLIC_META_PIXEL_ID && <MetaPixel pixelId={process.env.NEXT_PUBLIC_META_PIXEL_ID} />}
          {process.env.NEXT_PUBLIC_CLARITY_ID && <MicrosoftClarity projectId={process.env.NEXT_PUBLIC_CLARITY_ID} />}
        </CookieConsentProvider>
      </body>
    </html>
  );
}
