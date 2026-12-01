'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle, ShieldCheck, Plus, Minus, X, MessageCircle } from 'lucide-react';
import ProductCollection from '@/components/ProductCollection';
import { getShopifyProducts, isShopifyConfigured } from '@/services/shopifyService';
import Image from 'next/image';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

// Dynamically import Lottie to avoid SSR issues
const Lottie = dynamic(() => import('react-lottie-player'), { ssr: false });
import { Product } from '@/types';
import InfluencerSection from './influencer-section';
import SeriesSection from '@/components/SeriesSection';
import SamenstelDemo from '@/components/SamenstelDemo';
import KeurmerkSlider from '@/components/KeurmerkSlider';
import { HOME_VRAGEN } from '@/lib/homeVragen';

import { SERIES, prijs, type SerieSlug, type VanafPrijs } from '@/lib/kast';


interface HomeProps {
  /** Producten die de server al heeft opgehaald; zonder deze haalt de pagina ze zelf op. */
  initialProducts?: Product[];
  /** Laagste prijs per serie, voor de drie seriekaarten. */
  vanafPrijzen?: Partial<Record<SerieSlug, VanafPrijs>>;
}

// De drie uitgelichte kaarten onder de topproducten.
const UITGELICHT = [
  {
    foto: '/kasten/slide-licht.jpg',
    alt: 'Witte wasmachinekast met open bovenkast en een wasmand op de uittrekbare plank',
    titel: 'Alles heeft een plek',
    knop: 'Bekijk de kasten',
    donker: false,
    positie: 'object-right',
  },
  {
    foto: '/kasten/slide-donker.jpg',
    alt: 'Verstelbare pootjes onder een antraciet wasmachinekast',
    titel: 'Draagt tot 240 kg',
    knop: 'Meer info',
    donker: true,
    positie: 'object-center',
  },
  {
    foto: '/kasten/slide-wasmand.jpg',
    alt: 'Wasmand op de uittrekbare plank onder de wasmachine',
    titel: 'Wasmand op werkhoogte',
    knop: 'Meer info',
    donker: false,
    positie: 'object-right',
  },
];

export default function Home({ initialProducts, vanafPrijzen = {} }: HomeProps) {
  const router = useRouter();
  const hasInitialProducts = !!initialProducts && initialProducts.length > 0;
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [loading, setLoading] = useState(!hasInitialProducts);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [thumbsUpAnimation, setThumbsUpAnimation] = useState(null);
  const [thumbAnimationKey, setThumbAnimationKey] = useState(0);
  const [starAnimation, setStarAnimation] = useState(null);
  const [starAnimationKey, setStarAnimationKey] = useState(0);
  const [refundAnimation, setRefundAnimation] = useState(null);
  const [refundAnimationKey, setRefundAnimationKey] = useState(0);
  const [boxAnimation, setBoxAnimation] = useState(null);
  const [boxAnimationKey, setBoxAnimationKey] = useState(0);
  const [badgeAnimation, setBadgeAnimation] = useState(null);
  const [badgeAnimationKey, setBadgeAnimationKey] = useState(0);
  const [headsetAnimation, setHeadsetAnimation] = useState(null);
  const [headsetAnimationKey, setHeadsetAnimationKey] = useState(0);
  const [animationsLoaded, setAnimationsLoaded] = useState(false);
  const faqTitleRef = useRef<HTMLHeadingElement>(null);
  const [faqIsVisible, setFaqIsVisible] = useState(false);
  const [showWhatsAppPopup, setShowWhatsAppPopup] = useState(false);
  const [whatsAppPopupRendered, setWhatsAppPopupRendered] = useState(false);

  const openWhatsAppPopup = () => {
    setWhatsAppPopupRendered(true);
    setTimeout(() => setShowWhatsAppPopup(true), 10);
  };

  const closeWhatsAppPopup = () => {
    setShowWhatsAppPopup(false);
    setTimeout(() => setWhatsAppPopupRendered(false), 300);
  };

  const handleHeroWhatsApp = () => {
    if (window.innerWidth >= 1024) {
      openWhatsAppPopup();
    } else {
      window.open('https://wa.link/m8pwan', '_blank');
    }
  };
  // Parallax van de reviewkolommen: rechtstreeks op het element, niet via state
  const parallaxLeftRef = useRef<HTMLDivElement>(null);
  const parallaxRightRef = useRef<HTMLDivElement>(null);
  const paymentOptionsRef = useRef<HTMLDivElement>(null);
  const [paymentMethodIndex, setPaymentMethodIndex] = useState(0);
  const [isPaymentSectionVisible, setIsPaymentSectionVisible] = useState(false);
  
  const paymentMethods = [
    { name: 'PayPal', image: '/PayPal.png' },
    { name: 'Klarna', image: '/Klarna.png' },
    { name: 'Mastercard', image: '/Mastercard.png' },
    { name: 'Visa', image: '/Visa.png' },
    { name: 'ApplePay', image: '/ApplePay.png' }
  ];
  
  // Payment Options Animation Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsPaymentSectionVisible(true);
          } else {
            setIsPaymentSectionVisible(false);
            setPaymentMethodIndex(0);
          }
        });
      },
      { threshold: 0.3 }
    );

    if (paymentOptionsRef.current) {
      observer.observe(paymentOptionsRef.current);
    }

    return () => {
      if (paymentOptionsRef.current) {
        observer.unobserve(paymentOptionsRef.current);
      }
    };
  }, []);

  // Payment method rotation animation
  useEffect(() => {
    if (!isPaymentSectionVisible) return;

    const interval = setInterval(() => {
      setPaymentMethodIndex((prev) => (prev + 1) % paymentMethods.length);
    }, 2000); // Switch every 2 seconds

    return () => clearInterval(interval);
  }, [isPaymentSectionVisible, paymentMethods.length]);

  // FAQ Title Animation Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setFaqIsVisible(true);
          }
        });
      },
      { threshold: 0.3 }
    );

    if (faqTitleRef.current) {
      observer.observe(faqTitleRef.current);
    }

    return () => {
      if (faqTitleRef.current) {
        observer.unobserve(faqTitleRef.current);
      }
    };
  }, []);
  const [currentSlide, setCurrentSlide] = useState(0);
  

  // Load Lottie animations lazily when they're needed
  const loadAnimations = useCallback(() => {
    if (animationsLoaded) return;
    
    Promise.all([
      fetch('/wired-outline-267-like-thumb-up-hover-up (1).json').then(r => r.json()),
      fetch('/wired-outline-237-star-rating-hover-pinch (1).json').then(r => r.json()),
      fetch('/wired-outline-2115-refund-hover-pinch.json').then(r => r.json()),
      fetch('/wired-outline-108-box-hover-squeeze.json').then(r => r.json()),
      fetch('/wired-outline-434-prize-padge-ribbon-hover-pinch (1).json').then(r => r.json()),
      fetch('/wired-outline-463-headset-customer-support-hover-pinch.json').then(r => r.json())
    ])
    .then(([thumbData, starData, refundData, boxData, badgeData, headsetData]) => {
      setThumbsUpAnimation(thumbData);
      setStarAnimation(starData);
      setRefundAnimation(refundData);
      setBoxAnimation(boxData);
      setBadgeAnimation(badgeData);
      setHeadsetAnimation(headsetData);
      setAnimationsLoaded(true);
    })
    .catch(error => {
      console.error('Error loading animations:', error);
      setAnimationsLoaded(true); // Show fallbacks if loading fails
    });
  }, [animationsLoaded]);

  // Load animations when component becomes visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadAnimations();
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    const trustSection = document.querySelector('[data-trust-indicators]');
    if (trustSection) {
      observer.observe(trustSection);
    }

    return () => observer.disconnect();
  }, [loadAnimations]);

  // Parallax van de reviewkolommen. De verschuiving wordt rechtstreeks op de
  // twee kolommen gezet, hooguit één keer per beeldje. Via state zou de hele
  // homepage bij elke scrollbeweging opnieuw getekend worden.
  useEffect(() => {
    let wachtend = false;
    const pasToe = () => {
      wachtend = false;
      const y = window.scrollY;
      if (parallaxLeftRef.current) parallaxLeftRef.current.style.transform = `translateY(${y * -0.1}px)`;
      if (parallaxRightRef.current) parallaxRightRef.current.style.transform = `translateY(${-400 + y * 0.2}px)`;
    };
    const handleScroll = () => {
      if (wachtend) return;
      wachtend = true;
      requestAnimationFrame(pasToe);
    };

    pasToe();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  
  // Load products from Shopify
  useEffect(() => {
    if (hasInitialProducts) return; // de server heeft ze al meegestuurd
    const loadProducts = async () => {
      setLoading(true);
      try {
        // Always try to load from Shopify first
        const shopifyProducts = await getShopifyProducts(8);
        if (shopifyProducts.length > 0) {
          setProducts(shopifyProducts);
        } else {
          console.log('⚠️ No Shopify products found');
          setProducts([]);
        }
      } catch (error) {
        console.error('Error loading products:', error);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);
  

  // Carousel scroll detection
  useEffect(() => {
    const handleCarouselScroll = (e: Event) => {
      const container = e.target as HTMLElement;
      const slideWidth = container.clientWidth * 0.85; // 85% width per slide
      const scrollLeft = container.scrollLeft;
      const newSlideIndex = Math.round(scrollLeft / slideWidth);
      setCurrentSlide(newSlideIndex);
    };

    const carouselContainer = document.querySelector('.snap-x');
    if (carouselContainer) {
      carouselContainer.addEventListener('scroll', handleCarouselScroll);
      return () => carouselContainer.removeEventListener('scroll', handleCarouselScroll);
    }
  }, []);

  // Scroll indicators for mobile carousels - Apple Style
  useEffect(() => {
    const updateIndicators = (carouselId: string, indicatorPrefix: string, totalSlides: number) => {
      const carousel = document.getElementById(carouselId);
      if (!carousel) return null;

      const handleScroll = () => {
        const scrollLeft = carousel.scrollLeft;
        const slideWidth = carousel.scrollWidth / totalSlides;
        const activeIndex = Math.round(scrollLeft / slideWidth);

        for (let i = 0; i < totalSlides; i++) {
          const indicator = document.getElementById(`${indicatorPrefix}-${i}`);
          if (indicator) {
            if (i === activeIndex) {
              // Active: wider and darker
              indicator.className = 'w-6 h-1.5 rounded-full bg-gray-800 transition-all duration-300';
            } else {
              // Inactive: small dot
              indicator.className = 'w-1.5 h-1.5 rounded-full bg-gray-400 transition-all duration-300';
            }
          }
        }
      };

      carousel.addEventListener('scroll', handleScroll);
      return () => carousel.removeEventListener('scroll', handleScroll);
    };

    const cleanup1 = updateIndicators('mobile-carousel-1', 'indicator-1', 3);
    const cleanup2 = updateIndicators('carousel-container-2', 'indicator-2', 3);

    return () => {
      cleanup1?.();
      cleanup2?.();
    };
  }, []);

  // Drag to scroll functionality for carousel
  useEffect(() => {
    const carousels = document.querySelectorAll('.carousel-drag-scroll');
    if (carousels.length === 0) return;

    const setupCarousel = (carousel: Element) => {
      let isDragging = false;
      let startX = 0;
      let scrollStart = 0;
      let velocity = 0;
      let lastX = 0;
      let lastTime = Date.now();

      const onMouseDown = (e: MouseEvent) => {
        isDragging = true;
        startX = e.pageX;
        lastX = e.pageX;
        lastTime = Date.now();
        scrollStart = carousel.scrollLeft;
        velocity = 0;
        
        carousel.classList.add('cursor-grabbing');
        document.body.style.cursor = 'grabbing';
        document.body.style.userSelect = 'none';
      };

      const onMouseMove = (e: MouseEvent) => {
        if (!isDragging) return;
        
        e.preventDefault();
        
        const currentTime = Date.now();
        const timeElapsed = currentTime - lastTime;
        const distance = e.pageX - startX;
        
        if (timeElapsed > 0) {
          velocity = (e.pageX - lastX) / timeElapsed;
        }
        
        carousel.scrollLeft = scrollStart - distance;
        
        lastX = e.pageX;
        lastTime = currentTime;
      };

      const onMouseUp = () => {
        if (!isDragging) return;
        
        isDragging = false;
        carousel.classList.remove('cursor-grabbing');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        // Add momentum
        if (Math.abs(velocity) > 0.5) {
          let momentum = velocity * 50;
          const decelerate = () => {
            if (Math.abs(momentum) > 0.1) {
              carousel.scrollLeft -= momentum;
              momentum *= 0.95;
              requestAnimationFrame(decelerate);
            }
          };
          decelerate();
        }
      };

      const onMouseLeave = () => {
        if (isDragging) {
          onMouseUp();
        }
      };

      carousel.addEventListener('mousedown', onMouseDown as EventListener);
      window.addEventListener('mousemove', onMouseMove as EventListener);
      window.addEventListener('mouseup', onMouseUp);
      carousel.addEventListener('mouseleave', onMouseLeave);

      // Prevent default drag behavior on links and images
      const preventDrag = (e: Event) => {
        if (isDragging) {
          e.preventDefault();
        }
      };
      
      const links = carousel.querySelectorAll('a');
      links.forEach(link => {
        link.addEventListener('dragstart', preventDrag);
        link.addEventListener('click', (e) => {
          if (Math.abs(carousel.scrollLeft - scrollStart) > 5) {
            e.preventDefault();
          }
        });
      });

      return () => {
        carousel.removeEventListener('mousedown', onMouseDown as EventListener);
        window.removeEventListener('mousemove', onMouseMove as EventListener);
        window.removeEventListener('mouseup', onMouseUp);
        carousel.removeEventListener('mouseleave', onMouseLeave);
        links.forEach(link => link.removeEventListener('dragstart', preventDrag));
      };
    };

    const cleanupFunctions: (() => void)[] = [];
    carousels.forEach(carousel => {
      const cleanup = setupCarousel(carousel);
      cleanupFunctions.push(cleanup);
    });

    return () => {
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  }, []);
  
  // Wat een wasmachinekast doet. Dit zijn productkenmerken, geen uitspraken van klanten.
  const redenen = [
    { title: 'Wassen op werkhoogte', text: 'Wasmachine en droger staan op heuphoogte. In- en uitladen gaat zonder bukken.' },
    { title: 'Plank voor je wasmand', text: 'Onder elke machine zit een uittrekbare plank. Zet je wasmand erop en vouw de was meteen op.' },
    { title: 'Draagt 120 tot 240 kg', text: 'De kasten zijn gemaakt voor zware machines: 120 kg bij Enkel en Stapel, 240 kg bij Dubbel.' },
    { title: 'Soft-close', text: 'Deuren en lades sluiten zacht en stil.' },
    { title: 'Tegen vocht bestand', text: 'De melamine afwerking kan tegen vocht. Schoonmaken doe je met een zachte doek.' },
    { title: 'Minder trillingen', text: 'Antitrilpootjes houden de machine op zijn plaats tijdens het centrifugeren.' },
    { title: 'Met kiepzekering', text: 'Elke kast heeft een kiepzekering.' },
    { title: 'Leidingen uit het zicht', text: 'Het leidingwerk verdwijnt achter de kast, zodat je wasruimte er rustig uitziet.' },
    { title: 'Staat altijd recht', text: 'Verstelbare steunen vangen kleine oneffenheden in de vloer op en verdelen het gewicht.' },
    { title: 'Metalen handgrepen', text: 'Massief metaal, naar keuze in zwart of zilver.' },
    { title: '10 jaar garantie', text: 'Gemaakt om lang mee te gaan, met tien jaar garantie op elke kast.' },
    { title: 'Wit of antraciet', text: 'Elke kast is er in twee kleuren, zodat hij bij je wasruimte past.' },
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      {/* Hero Section */}
      {/* Mobiel: de demo van de samensteller als hero, in een kamer (foto van wand en vloer) waar de
          muis de kasten neerzet, met de kop erboven. Het hele blok is de link naar de samensteller. */}
      <section className="md:hidden mx-3 mt-3 mb-2">
        <Link
          href="/samenstellen"
          prefetch={true}
          aria-label="Nu samenstellen: stel je eigen wasmachinekast samen"
          className="relative block overflow-hidden rounded-3xl group"
          // Op een kleine telefoon blijft de knop boven de zwevende knoppen (WhatsApp, cadeautje) onderin.
          style={{ height: 'clamp(27rem, calc(100svh - 12.5rem), 35rem)' }}
        >
          <SamenstelDemo boven={156} kamer />
          <div className="relative z-10 h-full flex flex-col justify-between p-6">
            <div>
              <h1>
                {/* Op een smalle telefoon iets kleiner, zodat de kop op twee regels blijft en boven de kasten past */}
                <span className="block text-[length:min(2rem,9vw)] font-bold text-white leading-[1.06] mb-2">
                  Bouw je <span className="playfair-italic">wasplek</span>, kast voor kast.
                </span>
                <span className="block text-sm font-normal text-white max-w-[17rem]">
                  Stel je wasmachinekast zelf samen, passend bij jouw ruimte.
                </span>
              </h1>
            </div>
            {/* De knop staat op de lichte vloer: donker glas, zodat de witte tekst leesbaar blijft. */}
            <div className="inline-flex items-center justify-between bg-black/45 backdrop-blur-sm text-white pl-6 pr-4 py-3 rounded-full group-hover:bg-black/55 transition-colors border border-white/40 w-full">
              <span className="text-lg font-semibold whitespace-nowrap">Nu samenstellen</span>
              <div className="w-6 h-6 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white flex items-center justify-center">
                <ArrowRight className="w-4 h-4 text-white -rotate-45 stroke-[3]" />
              </div>
            </div>
          </div>
        </Link>
      </section>

      {/* Desktop Hero Section */}
      <section className="hidden md:block relative mb-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl overflow-hidden">

            {/* Desktop Layout - 2 Blocks: Left (2/3) + Right (1/3), right is square */}
            <div className="hidden md:grid md:grid-cols-3 gap-4 auto-rows-fr">
              {/* Left Block - Large (2/3 width) */}
              <div className="col-span-2 relative overflow-hidden rounded-2xl min-h-[400px] lg:min-h-[440px]">
                <div className="foto-laadt absolute inset-0 z-0">
                  {/* Desktop: de foto met de vrouw die rechts tegen de kast leunt. Ze staat helemaal
                      rechts in beeld, dus de foto schuift daar zo ver mogelijk naartoe. */}
                  <Image 
                    src="/kasten/hero-wasplek-vrouw.jpg" 
                    alt="Vrouw leunt tegen een witte wasmachinekast met wasmachine en droger, tegen een saliegroene wand" 
                    fill
                    sizes="(max-width: 1280px) 66vw, 820px"
                    className="hidden lg:block object-cover object-[90%_center]"
                    priority
                  />
                  {/* Tablet (staand): het blok is daar te smal voor tekst, kast én vrouw naast elkaar;
                      daarom dezelfde foto zonder de vrouw. */}
                  <Image 
                    src="/kasten/hero-wasplek.jpg" 
                    alt="Witte wasmachinekast met wasmachine en droger tegen een saliegroene wand" 
                    fill
                    sizes="66vw"
                    className="lg:hidden object-cover object-[55%_center]"
                  />
                  {/* Links iets donkerder, zodat de witte tekst goed leesbaar is */}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/20 to-transparent"></div>
                </div>
                <div className="relative z-10 p-8 lg:p-10 xl:p-14 flex flex-col justify-between h-full">
                  <div>
                    {/* Op smalle desktop (lg) kleiner en smaller, zodat de tekst links van de kast blijft */}
                    <p role="heading" aria-level={1} className="text-3xl lg:text-4xl xl:text-[3.3rem] font-bold text-white leading-[1.05] mb-3 lg:mb-4 max-w-[13.5rem] lg:max-w-[15.5rem] xl:max-w-[22.5rem]">
                      Van washok naar <span className="playfair-italic">wasplek</span>.
                    </p>
                    <p className="text-sm lg:text-base xl:text-lg text-white max-w-[13.5rem] lg:max-w-[15.5rem] xl:max-w-[21rem]">
                      Wasmachinekasten die je zelf samenstelt, passend bij jouw ruimte.
                    </p>
                  </div>
                  <div className="flex items-center gap-4 mt-8">
                    <Link
                      href="/samenstellen"
                      prefetch={true}
                      className="inline-flex items-center justify-between bg-white/20 backdrop-blur-sm text-white pl-6 pr-4 py-3 rounded-full hover:bg-white/30 transition-colors border border-white/50"
                    >
                      <span className="text-lg font-semibold mr-3">Stel samen</span>
                      <div className="w-6 h-6 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white flex items-center justify-center">
                        <ArrowRight className="w-4 h-4 text-white -rotate-45 stroke-[3]" />
                      </div>
                    </Link>
                  </div>
                </div>
              </div>
              
              {/* Rechterblok: doorlopende demo van de samensteller; het hele blok is de link */}
              <Link
                href="/samenstellen"
                prefetch={true}
                aria-label="Nu samenstellen: stel je eigen wasmachinekast samen"
                className="col-span-1 relative overflow-hidden rounded-2xl block group"
              >
                <SamenstelDemo />
                <div className="relative z-10 p-5 lg:p-10 flex flex-col justify-end h-full">
                  <div className="inline-flex items-center justify-between bg-white/20 backdrop-blur-sm text-white pl-5 lg:pl-6 pr-4 py-3 rounded-full group-hover:bg-white/30 transition-colors border border-white/50 w-full">
                    <span className="text-sm lg:text-base font-semibold whitespace-nowrap">Nu samenstellen</span>
                    <div className="w-6 h-6 rounded-full bg-white/30 backdrop-blur-sm border-2 border-white flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 text-white -rotate-45 stroke-[3]" />
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators Section */}
      <section className="pt-2 pb-6" style={{ backgroundColor: '#f6f7f5' }} data-trust-indicators>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Mobile Layout - horizontal, each item in own third */}
          <div className="md:hidden">
            <div className="flex items-center w-full">
              {/* Links: de keurmerken schuiven voorbij */}
              <div className="flex-1 min-w-0 flex items-center justify-start">
                <KeurmerkSlider />
              </div>

              {/* Alleen het Trustpilot-logo, zonder sterren */}
              <div className="flex-1 flex items-center justify-center">
                <Image src="/trustpilot-logo-zwart.png" alt="Trustpilot" width={485} height={120} className="h-[18px] w-auto flex-shrink-0" />
              </div>

              {/* Rechts */}
              <div className="flex-1 flex items-center justify-end gap-1.5" onMouseEnter={() => setRefundAnimationKey(prev => prev + 1)}>
                <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                  {animationsLoaded && refundAnimation ? (
                    <Lottie key={refundAnimationKey} animationData={refundAnimation} play={refundAnimationKey > 0} loop={false} style={{ width: 20, height: 20 }} />
                  ) : (
                    <svg className="w-4 h-4 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </div>
                <span className="text-[9px] font-bold text-gray-900 leading-tight">30 dagen geld-terug-garantie</span>
              </div>
                </div>
              </div>

          {/* Desktop Layout - Row */}
          <div className="hidden md:flex w-full">
            <div className="flex items-center justify-between w-full">
            {/* De keurmerken schuiven voorbij */}
            <KeurmerkSlider groot />

            <div className="w-px h-6 bg-gray-300 flex-shrink-0" />

            {/* 4.8 rating */}
            {/* Alleen het Trustpilot-logo, zonder sterren */}
            <div className="flex items-center cursor-pointer">
              <Image src="/trustpilot-logo-zwart.png" alt="Trustpilot" width={485} height={120} className="h-[22px] lg:h-6 w-auto flex-shrink-0" />
            </div>

            <div className="w-px h-6 bg-gray-300 flex-shrink-0" />

            {/* 30 dagen garantie */}
            <div className="flex items-center gap-2 cursor-pointer" onMouseEnter={() => setRefundAnimationKey(prev => prev + 1)}>
              <div className="w-7 h-7 flex-shrink-0 flex items-center justify-center">
                {animationsLoaded && refundAnimation ? (
                  <Lottie key={refundAnimationKey} animationData={refundAnimation} play={refundAnimationKey > 0} loop={false} style={{ width: 28, height: 28 }} />
                ) : (
                  <svg className="w-5 h-5 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
              </div>
              <div className="text-xs font-bold text-gray-900 whitespace-nowrap">30 dagen geld-terug-garantie</div>
            </div>

            <div className="w-px h-6 bg-gray-300 flex-shrink-0" />

            {/* 10 jaar garantie */}
            <Link href="/wasmachinekasten" className="flex items-center gap-2 cursor-pointer group">
              {/* Alleen het icoon, zonder vlakje eromheen: zelfde lijnstijl als de andere iconen in deze balk */}
              <div className="w-7 h-7 flex-shrink-0 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-gray-900 group-hover:scale-110 transition-transform duration-200" strokeWidth={1.6} />
              </div>
              <div className="flex flex-col">
                <div className="text-xs font-bold text-gray-900 leading-tight">10 jaar garantie</div>
                <span className="text-[10px] font-bold rounded-full" style={{ color: '#019de7' }}>
                  Op elke kast
                </span>
              </div>
            </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Ontdek onze series: direct onder de hero, vóór de topproducten */}
      <SeriesSection />

      {/* Product Collection */}
      {loading ? (
        <section id="topproducten" className="py-16 relative" style={{ backgroundColor: '#f6f7f5' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="flex items-start justify-between mb-12">
              <div className="flex-1">
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                  <span className="playfair-italic">Top</span> producten
                </h2>
                <p className="text-lg text-gray-900">
                  Voor elke wasruimte een passende opstelling.
                </p>
              </div>
              <div className="md:hidden flex items-center text-blue-600 font-medium text-sm mt-2">
                <span className="mr-2">Bekijk de hele collectie</span>
              </div>
            </div>

            {/* Skeleton Grid (4 cards) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="group block">
                  {/* Image skeleton */}
                  <div className="relative mb-4">
                    <div className="absolute top-3 left-3 z-10 h-6 w-28 rounded animate-shimmer"></div>
                    <div className="relative rounded-lg overflow-hidden animate-shimmer" style={{ height: '280px' }}></div>
                  </div>

                  {/* Text skeletons */}
                  <div className="space-y-3">
                    {/* rating pill */}
                    <div className="h-6 w-32 rounded-full animate-shimmer"></div>
                    {/* title */}
                    <div className="h-5 w-3/4 rounded animate-shimmer"></div>
                    {/* description */}
                    <div className="h-4 w-full rounded animate-shimmer"></div>
                    <div className="h-4 w-5/6 rounded animate-shimmer"></div>
                    {/* price row */}
                    <div className="flex items-center space-x-3">
                      <div className="h-6 w-24 rounded animate-shimmer"></div>
                      <div className="h-4 w-16 rounded animate-shimmer"></div>
                    </div>
                    {/* color dots */}
                    <div className="flex items-center space-x-2 pt-1">
                      {Array.from({ length: 5 }).map((__, j) => (
                        <div key={j} className="w-5 h-5 rounded-full animate-shimmer"></div>
                      ))}
                      <div className="h-4 w-8 rounded animate-shimmer"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <ProductCollection 
          id="topproducten"
          title="Top producten"
          titleNode={<h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2"><span className="playfair-italic">Top</span> producten</h2>}
          subtitle="Voor elke wasruimte een passende opstelling."
          products={products.slice(0, 7)}
          samenstelPlek={4}
        />
      )}

      {/* Mobile Version - Horizontal Scroll */}
      <section className="md:hidden pt-8 pb-8" style={{ backgroundColor: '#f6f7f5' }}>
        <h2 className="sr-only">Zo helpt een wasmachinekast</h2>
        <div className="max-w-7xl mx-auto px-4">
          {/* Carousel Container */}
          <div 
            id="mobile-carousel-1"
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-4 px-4"
          >
            {UITGELICHT.map(slide => (
              <div key={slide.titel} className="min-w-[85%] flex-shrink-0 snap-center">
                <div className="relative rounded-2xl overflow-hidden h-[350px]">
                  <div className="foto-laadt absolute inset-0 z-0">
                    <Image src={slide.foto} alt={slide.alt} fill sizes="85vw" className={`object-cover ${slide.positie}`} />
                  </div>
                  {slide.donker ? (
                    <Link href="/wasmachinekasten" className="relative h-full flex flex-col justify-end cursor-pointer group">
                      <div className="bg-gradient-to-t from-black/90 via-black/70 to-transparent p-6">
                        <div className="flex flex-col space-y-3">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/20 backdrop-blur text-white w-fit">
                            Nieuw
                          </span>
                          <h3 className="text-2xl font-bold text-white">{slide.titel}</h3>
                          <div className="inline-flex items-center px-5 py-2.5 rounded-full text-white text-sm font-medium w-fit transition-all hover:opacity-90 mt-1" style={{ backgroundColor: '#9CAFAA' }}>
                            {slide.knop}
                          </div>
                        </div>
                      </div>
                    </Link>
                  ) : (
                    <Link href="/wasmachinekasten" className="relative z-10 px-5 pt-5 pb-5 h-full flex flex-col cursor-pointer group">
                      <div className="flex flex-col space-y-3">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white text-gray-900 w-fit">
                          Nieuw
                        </span>
                        <h3 className="text-2xl font-bold text-gray-900">{slide.titel}</h3>
                        <div className="inline-flex items-center px-5 py-2.5 rounded-full text-white text-sm font-medium w-fit transition-all hover:opacity-90 mt-2" style={{ backgroundColor: '#9CAFAA' }}>
                          {slide.knop}
                        </div>
                      </div>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
          
          {/* Scroll Indicators - Apple Style */}
          <div className="flex justify-center mt-6">
            <div className="flex gap-1.5 px-2.5 py-1.5 bg-gray-200/60 backdrop-blur-sm rounded-full">
              <div id="indicator-1-0" className="w-6 h-1.5 rounded-full bg-gray-800 transition-all duration-300"></div>
              <div id="indicator-1-1" className="w-1.5 h-1.5 rounded-full bg-gray-400 transition-all duration-300"></div>
              <div id="indicator-1-2" className="w-1.5 h-1.5 rounded-full bg-gray-400 transition-all duration-300"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Desktop Version - Horizontal Carousel */}
      <section className="hidden md:block pt-8 pb-16 md:py-16 overflow-x-auto carousel-drag-scroll" style={{ backgroundColor: '#f6f7f5' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative -mx-4 sm:-mx-6 lg:-mx-8">
            {/* Carousel Container */}
            <div className="flex gap-6 pl-4 sm:pl-6 lg:pl-8" id="carousel-container">
{UITGELICHT.map(slide => (
                <div key={slide.titel} className="w-[600px] flex-shrink-0">
                  <div className="relative rounded-3xl overflow-hidden">
                    <div className="foto-laadt absolute inset-0 z-0">
                      <Image src={slide.foto} alt={slide.alt} fill sizes="600px" className={`object-cover ${slide.positie}`} draggable="false" />
                    </div>
                    {slide.donker ? (
                      <Link href="/wasmachinekasten" className="relative h-[400px] lg:h-[500px] flex flex-col justify-end cursor-pointer group" draggable="false">
                        <div className="bg-gradient-to-t from-black/90 via-black/70 to-transparent p-8 lg:p-12">
                          <div className="flex flex-col space-y-4 max-w-md">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/20 backdrop-blur text-white w-fit">
                              Nieuw
                            </span>
                            <p role="heading" aria-level={3} className="text-3xl lg:text-4xl font-bold text-white">{slide.titel}</p>
                            <div className="inline-flex items-center px-6 py-3 rounded-full text-white font-medium w-fit transition-all hover:opacity-90 mt-2" style={{ backgroundColor: '#9CAFAA' }}>
                              {slide.knop}
                            </div>
                          </div>
                        </div>
                      </Link>
                    ) : (
                      <Link href="/wasmachinekasten" className="relative z-10 px-4 lg:px-5 pt-4 lg:pt-5 pb-4 h-[400px] lg:h-[500px] flex flex-col cursor-pointer group" draggable="false">
                        <div className="flex flex-col max-w-sm space-y-4">
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white text-gray-900 w-fit">
                            Nieuw
                          </span>
                          <p role="heading" aria-level={3} className="text-3xl lg:text-4xl font-bold text-gray-900">{slide.titel}</p>
                          <div className="inline-flex items-center px-6 py-3 rounded-full text-white font-medium w-fit transition-all hover:opacity-90 mt-4" style={{ backgroundColor: '#9CAFAA' }}>
                            {slide.knop}
                          </div>
                        </div>
                      </Link>
                    )}
                  </div>
                </div>
              ))}

              {/* Right spacer - allows scrolling the last card to the left */}
              <div className="w-[calc(100vw-650px)] lg:w-[calc(100vw-700px)] flex-shrink-0"></div>
            </div>


            {/* Enhanced scroll behavior - hide scrollbar completely */}
            <style jsx>{`
              .carousel-drag-scroll {
                cursor: grab;
                user-select: none;
                scroll-snap-type: x mandatory;
              }
              .carousel-drag-scroll.cursor-grabbing {
                cursor: grabbing;
                scroll-snap-type: none;
              }
              .carousel-drag-scroll a,
              .carousel-drag-scroll button {
                pointer-events: auto;
                -webkit-user-drag: none;
                user-drag: none;
              }
              .carousel-drag-scroll img {
                pointer-events: none;
                -webkit-user-drag: none;
                user-drag: none;
              }
              .carousel-drag-scroll * {
                -webkit-user-drag: none;
                user-drag: none;
              }
              section[class*="overflow-x-auto"] {
                -ms-overflow-style: none !important;
                scrollbar-width: none !important;
                scroll-behavior: smooth;
                scroll-padding-right: 4rem;
                padding-right: 2rem;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar {
                display: none !important;
                width: 0px !important;
                height: 0px !important;
                background: transparent !important;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar-track {
                display: none !important;
                background: transparent !important;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar-thumb {
                display: none !important;
                background: transparent !important;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar-corner {
                display: none !important;
              }
              section[class*="overflow-x-auto"] * {
                -ms-overflow-style: none !important;
                scrollbar-width: none !important;
              }
              section[class*="overflow-x-auto"] *::-webkit-scrollbar {
                display: none !important;
                width: 0px !important;
                height: 0px !important;
              }
              .overflow-x-auto > div:first-child {
                scroll-snap-type: x mandatory;
                scroll-padding-left: 1rem;
              }
            `}</style>
          </div>
        </div>
      </section>

      {/* Waarom een wasmachinekast */}
      <section className="py-4 overflow-hidden" style={{ backgroundColor: '#f6f7f5', height: '500px' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Mobile Layout */}
          <div className="md:hidden">
            {/* Trustpilot Header */}
            <div className="text-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Waarom een <span className="playfair-italic">wasmachinekast</span>?
              </h2>
              <p className="text-gray-900 text-sm">
                Dit krijg je bij elke kast van Wasplek.
              </p>
            </div>

            {/* Mobile Reviews Carousel */}
            <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4">
              {redenen.slice(0, 6).map((reden, index) => (
                <div key={index} className="bg-white rounded-xl p-6 flex-shrink-0 w-80">
                  <CheckCircle className="w-8 h-8 mb-3" style={{ color: '#00B67A' }} />
                  <h3 className="font-semibold text-gray-900 mb-2">{reden.title}</h3>
                  <p className="text-gray-900 text-sm leading-relaxed">{reden.text}</p>
                </div>
              ))}
            </div>
            
            {/* Hide scrollbar on mobile */}
            <style jsx>{`
              .overflow-x-auto::-webkit-scrollbar {
                display: none;
              }
              .overflow-x-auto {
                -ms-overflow-style: none;
                scrollbar-width: none;
              }
            `}</style>
          </div>

          {/* Desktop Layout */}
          <div className="hidden md:grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Left side - Title and Trustpilot info */}
            <div className="flex flex-col justify-center items-center text-center" style={{ height: '500px' }}>
              <p role="heading" aria-level={2} className="text-4xl md:text-5xl font-semibold text-gray-900 mb-4 italic">
                Waarom een<br />
                <span className="playfair-italic" style={{ color: '#d6a99e' }}>wasmachinekast</span>?
              </p>
              <p className="text-lg text-gray-900">
                Dit krijg je bij elke kast van Wasplek.
              </p>
            </div>

            {/* Right side - Reviews grid with parallax */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Left column */}
              <div 
                ref={parallaxLeftRef}
                className="space-y-2"
                style={{ 
                  transform: 'translateY(0px)',
                  transition: 'transform 0.1s ease-out'
                }}
              >
                {redenen.slice(0, 5).map((reden, index) => (
                  <div key={index} className="bg-white p-4 rounded-lg">
                    <CheckCircle className="w-6 h-6 mb-2" style={{ color: '#00b67b' }} />
                    <p role="heading" aria-level={3} className="text-lg font-bold text-gray-900 mb-1">{reden.title}</p>
                    <p className="text-gray-900 text-sm leading-relaxed">{reden.text}</p>
                  </div>
                ))}
              </div>
              
              {/* Right column */}
              <div 
                ref={parallaxRightRef}
                className="space-y-2"
                style={{ 
                  transform: 'translateY(-400px)',
                  transition: 'transform 0.1s ease-out'
                }}
              >
                {[redenen[11], redenen[10], redenen[8], redenen[9], redenen[5], redenen[6], redenen[7]].map((reden, index) => (
                  <div key={index + 4} className="bg-white p-4 rounded-lg">
                    <CheckCircle className="w-6 h-6 mb-2" style={{ color: '#00b67b' }} />
                    <p role="heading" aria-level={3} className="text-lg font-bold text-gray-900 mb-1">{reden.title}</p>
                    <p className="text-gray-900 text-sm leading-relaxed">{reden.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* De drie series met hun vanaf-prijs */}
      <section className="pt-8 pb-8 md:py-16 overflow-x-auto carousel-drag-scroll" style={{ backgroundColor: '#f6f7f5' }}>
        <h2 className="sr-only">De series en hun prijzen</h2>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative -mx-4 sm:-mx-6 lg:-mx-8">
            {/* Carousel Container */}
            <div 
              className="flex gap-6 pl-4 sm:pl-6 lg:pl-8" 
              id="carousel-container-2"
            >
{SERIES.map(({ slug, titel, label, foto }) => {
                const vanaf = vanafPrijzen[slug];
                return (
                  <div key={slug} className="w-[85%] md:w-[600px] flex-shrink-0">
                    <div className="relative rounded-3xl overflow-hidden">
                      <div className="foto-laadt absolute inset-0">
                        <Image
                          src={foto}
                          alt={`Wasmachinekast uit de ${titel}-serie`}
                          fill
                          sizes="(max-width: 768px) 85vw, 600px"
                          className="object-cover"
                          draggable="false"
                        />
                      </div>

                      <Link href={`/wasmachinekasten/${slug}`} className="relative px-4 lg:px-5 pt-4 lg:pt-5 pb-4 h-[400px] lg:h-[500px] flex flex-col cursor-pointer group" draggable="false">
                        <div className="flex flex-col max-w-sm">
                          <h3 className="flex flex-col mb-1">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/90 backdrop-blur text-gray-900 w-fit mb-2">
                              {label}
                            </span>
                            <span className="text-3xl lg:text-4xl font-bold text-gray-900 group-hover:opacity-80 transition-opacity">
                              {titel}-serie
                            </span>
                          </h3>
                          {vanaf && (
                            <div className="text-gray-900">
                              <p className="text-lg">
                                Vanaf <span className="font-bold">{prijs(vanaf.prijs)}</span>{' '}
                                {vanaf.was && <span className="text-sm text-gray-900 line-through">{prijs(vanaf.was)}</span>}{' '}
                                of <span className="font-bold">3x {prijs(Math.round((vanaf.prijs / 3) * 100) / 100)}</span>
                              </p>
                              <p className="text-sm text-gray-900">
                                in 3 delen betalen*
                              </p>
                            </div>
                          )}
                        </div>
                      </Link>
                    </div>
                  </div>
                );
              })}

              {/* Right spacer - allows scrolling the last card to the left */}
              <div className="w-[calc(100vw-650px)] lg:w-[calc(100vw-700px)] flex-shrink-0"></div>
            </div>

            {/* Enhanced scroll behavior - hide scrollbar completely */}
            <style jsx>{`
              section[class*="overflow-x-auto"] {
                -ms-overflow-style: none !important;
                scrollbar-width: none !important;
                scroll-behavior: smooth;
                scroll-padding-right: 4rem;
                padding-right: 2rem;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar {
                display: none !important;
                width: 0px !important;
                height: 0px !important;
                background: transparent !important;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar-track {
                display: none !important;
                background: transparent !important;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar-thumb {
                display: none !important;
                background: transparent !important;
              }
              section[class*="overflow-x-auto"]::-webkit-scrollbar-corner {
                display: none !important;
              }
              section[class*="overflow-x-auto"] * {
                -ms-overflow-style: none !important;
                scrollbar-width: none !important;
              }
              section[class*="overflow-x-auto"] *::-webkit-scrollbar {
                display: none !important;
                width: 0px !important;
                height: 0px !important;
              }
              .overflow-x-auto > div:first-child {
                scroll-snap-type: x mandatory;
                scroll-padding-left: 1rem;
              }
            `}</style>
          </div>
        </div>
      </section>
      
      {/* Scroll Indicators - Apple Style - Mobile Only - Outside scrollable area */}
      <div className="flex md:hidden justify-center pb-8" style={{ backgroundColor: '#f6f7f5' }}>
        <div className="flex gap-1.5 px-2.5 py-1.5 bg-gray-200/60 backdrop-blur-sm rounded-full">
          <div id="indicator-2-0" className="w-6 h-1.5 rounded-full bg-gray-800 transition-all duration-300"></div>
          <div id="indicator-2-1" className="w-1.5 h-1.5 rounded-full bg-gray-400 transition-all duration-300"></div>
          <div id="indicator-2-2" className="w-1.5 h-1.5 rounded-full bg-gray-400 transition-all duration-300"></div>
        </div>
      </div>

      {/* Brede banner */}
      <section className="py-8 sm:py-16" style={{ backgroundColor: '#f6f7f5' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="foto-laadt rounded-xl sm:rounded-2xl overflow-hidden h-[280px] sm:h-[400px] relative group">
            <Image
              src="/kasten/banner.jpg"
              alt="Wasmachinekast in het avondlicht"
              fill
              className="object-cover object-[70%_center] transition-transform duration-[1500ms] ease-out group-hover:scale-[1.03]"
              quality={75}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 1280px"
            />
            {/* Donkere waas achter de tekst: op een smal scherm staat de kast erachter. */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/10 sm:from-black/60 sm:via-black/15 sm:to-transparent" />
            <div className="relative h-full flex flex-col justify-center p-4 sm:p-12">
              <div className="max-w-lg">
                <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold text-white mb-3 sm:mb-6 leading-tight">
                  Wassen<br className="hidden sm:block" /> zonder bukken.
                </h2>
                <p className="text-xs sm:text-lg text-white mb-4 sm:mb-8 leading-relaxed hidden sm:block">
                  Wasmachine en droger op werkhoogte, een uittrekbare plank voor je wasmand en opbergruimte voor al je wasspullen.
                </p>
                <p className="text-xs text-white mb-4 leading-relaxed sm:hidden">
                  Wasmachine en droger op werkhoogte, met ruimte voor al je wasspullen.
                </p>
                {/* Mobile: Button and Certificates stacked */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                  <Link
                    href="/wasmachinekasten"
                    className="inline-flex items-center bg-white/20 backdrop-blur-sm text-white px-5 py-2.5 sm:px-6 sm:py-3 rounded-full font-medium hover:bg-white/30 transition-colors border border-white/50 w-fit text-sm sm:text-base"
                  >
                    Bekijk de kasten
                    <ArrowRight className="ml-2 h-3 w-3 sm:h-4 sm:w-4" />
                  </Link>
                  {/* Kenmerken */}
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    {['10 jaar garantie', 'Draagt 120–240 kg', 'Soft-close'].map(kenmerk => (
                      <span key={kenmerk} className="bg-white rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 text-[11px] sm:text-sm font-semibold text-gray-900">
                        {kenmerk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Influencer Section */}
      <InfluencerSection />

      {/* Service Features Section */}
      <section className="py-16" style={{ backgroundColor: '#f6f7f5' }}>
        <h2 className="sr-only">Service en zekerheid</h2>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Mobile Layout - Horizontal Scroll */}
          <div className="md:hidden">
            <div className="flex overflow-x-auto gap-4 pb-4 -mx-4 px-4">
              {/* Snelle bezorging - Mobile */}
              <div className="bg-white rounded-2xl p-6 text-center flex-shrink-0 w-64">
                <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">Bezorgd in 5–10 werkdagen</h3>
                <p className="text-xs text-gray-900 leading-relaxed">
                  We leveren in heel Nederland en België
                </p>
              </div>

              {/* Gratis retourneren - Mobile */}
              <div className="bg-white rounded-2xl p-6 text-center flex-shrink-0 w-64">
                <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">30 dagen bedenktijd</h3>
                <p className="text-xs text-gray-900 leading-relaxed">
                  Niet tevreden? Je kunt je kast binnen 30 dagen retourneren.
                </p>
              </div>

              {/* Uitgebreide garantie - Mobile */}
              <div className="bg-white rounded-2xl p-6 text-center flex-shrink-0 w-64">
                <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">10 jaar garantie</h3>
                <p className="text-xs text-gray-900 leading-relaxed">
                  Gemaakt om lang mee te gaan, met jarenlange zekerheid.
                </p>
              </div>

              {/* Flexibele betalingsopties - Mobile */}
              <div className="bg-white rounded-2xl p-6 text-center flex-shrink-0 w-64">
                <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center relative">
                  {paymentMethods.map((method, index) => (
                    <div
                      key={method.name}
                      className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ${
                        index === paymentMethodIndex && isPaymentSectionVisible
                          ? 'opacity-100 scale-100'
                          : 'opacity-0 scale-95 pointer-events-none'
                      }`}
                    >
                      {method.image && (
                        <Image 
                          src={method.image} 
                          alt={method.name} 
                          width={48}
                          height={30}
                          className="object-contain"
                        />
                      )}
                    </div>
                  ))}
                  {!isPaymentSectionVisible && (
                    <svg className="w-8 h-8 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 mb-3 text-sm">Flexibele betalingsopties</h3>
                <p className="text-xs text-gray-900 leading-relaxed">
                  Krijg vandaag wat je wilt. Betaal later of in meerdere rentevrije termijnen.
                </p>
              </div>
            </div>
            
            {/* Hide scrollbar on mobile */}
            <style jsx>{`
              .overflow-x-auto::-webkit-scrollbar {
                display: none;
              }
              .overflow-x-auto {
                -ms-overflow-style: none;
                scrollbar-width: none;
              }
            `}</style>
          </div>

          {/* Desktop Layout - Original Grid */}
          <div className="hidden md:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Snelle bezorging */}
            <div className="bg-white rounded-2xl p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center">
                <svg className="w-12 h-12 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p role="heading" aria-level={3} className="font-semibold text-gray-900 mb-3">Bezorgd in 5–10 werkdagen</p>
              <p className="text-sm text-gray-900 leading-relaxed">
                We leveren in heel Nederland en België
              </p>
            </div>

            {/* Gratis retourneren */}
            <div className="bg-white rounded-2xl p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center">
                <svg className="w-12 h-12 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
              </div>
              <p role="heading" aria-level={3} className="font-semibold text-gray-900 mb-3">30 dagen bedenktijd</p>
              <p className="text-sm text-gray-900 leading-relaxed">
                Niet tevreden? Je kunt je kast binnen 30 dagen retourneren.
              </p>
            </div>

            {/* Uitgebreide garantie */}
            <div className="bg-white rounded-2xl p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center">
                <svg className="w-12 h-12 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p role="heading" aria-level={3} className="font-semibold text-gray-900 mb-3">10 jaar garantie</p>
              <p className="text-sm text-gray-900 leading-relaxed">
                Gemaakt om lang mee te gaan, met jarenlange zekerheid.
              </p>
            </div>

            {/* Flexibele betalingsopties */}
            <div ref={paymentOptionsRef} className="bg-white rounded-2xl p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-6 flex items-center justify-center relative">
                {paymentMethods.map((method, index) => (
                  <div
                    key={method.name}
                    className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ${
                      index === paymentMethodIndex && isPaymentSectionVisible
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 scale-95 pointer-events-none'
                    }`}
                  >
                    {method.image && (
                      <Image 
                        src={method.image} 
                        alt={method.name} 
                        width={64}
                        height={40}
                        className="object-contain"
                      />
                    )}
                  </div>
                ))}
                {!isPaymentSectionVisible && (
                  <svg className="w-12 h-12 text-gray-900" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                )}
              </div>
              <p role="heading" aria-level={3} className="font-semibold text-gray-900 mb-3">Flexibele betalingsopties</p>
              <p className="text-sm text-gray-900 leading-relaxed">
                Krijg vandaag wat je wilt. Betaal later of in meerdere rentevrije termijnen.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Over de kasten: lopende tekst met links naar de series en de samensteller */}
      <section className="pt-4 pb-4" style={{ backgroundColor: '#f6f7f5' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl p-6 md:p-10">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">
              Een wasmachinekast kopen bij <span className="playfair-italic">Wasplek</span>
            </h2>
            <div className="space-y-3 text-gray-900 leading-relaxed mt-4 [&_a]:font-semibold [&_a]:text-gray-900 [&_a]:underline">
              <p>
                Een wasmachinekast maakt van je wasruimte een opgeruimde plek. De wasmachine en droger staan op werkhoogte, zodat je minder hoeft te bukken, en wasmiddel, wasmanden en strijkspullen verdwijnen achter een deur.
              </p>
              <p>
                Je kiest uit drie series. In een <Link href="/wasmachinekasten/dubbel">dubbele wasmachinekast</Link> staan de machines naast elkaar, in de Stapel-serie staan <Link href="/wasmachinekasten/stapel">wasmachine en droger op elkaar</Link>, en de Enkel-serie is een <Link href="/wasmachinekasten/enkel">kast voor één machine</Link>. Elke kast is er in wit en antraciet, met of zonder extra zijkasten. Alle modellen staan bij de <Link href="/wasmachinekasten">wasmachinekasten</Link>; weet je nog niet of je machines naast of op elkaar komen, kijk dan bij de <Link href="/wasmachine-droger-kast">kasten voor wasmachine en droger</Link>.
              </p>
              <p>
                Past een vaste opstelling niet in jouw ruimte? In de <Link href="/samenstellen">samensteller</Link> zet je losse kasten naast elkaar tot het klopt, en je ziet meteen de maten en de prijs. Op elke kast zit 10 jaar garantie en de levertijd is 5–10 werkdagen. Praktische uitleg over maten, aansluiten en inrichten vind je bij <Link href="/advies">advies voor je wasruimte</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16" style={{ backgroundColor: '#f6f7f5' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 ref={faqTitleRef} className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              <span className="relative inline-block">
                Veelgestelde vragen
                <svg width="100%" height="8" viewBox="0 0 100 8" fill="none" xmlns="http://www.w3.org/2000/svg" className="absolute -bottom-2 left-0" preserveAspectRatio="none">
                  <path 
                    d="M2 6C12 2, 22 4, 32 3C42 2, 52 5, 62 4C72 3, 82 6, 92 4C96 3, 98 5, 98 5" 
                    stroke="#ff6b35" 
                    strokeWidth="3" 
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray="100"
                    strokeDashoffset={faqIsVisible ? "0" : "100"}
                    style={{
                      filter: 'drop-shadow(0 2px 2px rgba(255, 107, 53, 0.3))',
                      transition: 'stroke-dashoffset 1.5s ease-in-out'
                    }}
                  />
                </svg>
              </span>
            </h2>
            <p className="text-lg text-gray-900">
              Hier vind je antwoorden op de meest gestelde vragen over onze producten en service.
            </p>
          </div>

          <div className="space-y-4">
            {HOME_VRAGEN.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={index} className="border border-gray-200 rounded-2xl overflow-hidden transition-all duration-300">
                  <button
                    className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                  >
                    <span className="font-medium text-gray-900 pr-4">{faq.question}</span>
                    <div className="flex-shrink-0">
                      <div className={`transition-transform duration-300 ease-in-out ${isOpen ? 'rotate-180' : 'rotate-0'}`}>
                        {isOpen ? (
                          <Minus className="w-5 h-5 text-gray-900" />
                        ) : (
                          <Plus className="w-5 h-5 text-gray-900" />
                        )}
                      </div>
                    </div>
                  </button>
                  <div 
                    className={`transition-all duration-500 ease-in-out overflow-hidden ${
                      isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
                    }`}
                    style={{
                      transitionProperty: 'max-height, opacity',
                    }}
                  >
                    <div className="px-6 pb-4">
                      <div className="border-t border-gray-200 pt-4">
                        <p className="text-gray-900 leading-relaxed">{faq.answer}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Contact CTA */}
          <div className="mt-12 text-center">
            <p className="text-gray-900 mb-6">
              Staat je vraag er niet bij? We helpen je graag verder!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={handleHeroWhatsApp}
                className="px-6 py-3 bg-gray-900 text-white rounded-full font-medium hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
              >
                <svg 
                  className="w-5 h-5" 
                  viewBox="0 0 24 24" 
                  fill="currentColor"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.485 3.488"/>
                </svg>
                WhatsApp
              </button>
              <a 
                href="/contact"
                className="px-6 py-3 border border-gray-300 text-gray-900 rounded-full font-medium hover:border-gray-400 hover:bg-gray-50 transition-colors inline-flex items-center justify-center"
              >
                Contact formulier
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* WhatsApp Popup */}
      {whatsAppPopupRendered && (
        <div
          className={`fixed inset-0 z-[60] flex items-center justify-center transition-opacity duration-300 ${
            showWhatsAppPopup ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={closeWhatsAppPopup}
          />
          <div
            className={`relative bg-white rounded-3xl shadow-2xl w-full max-w-sm mx-4 p-8 transition-all duration-300 ${
              showWhatsAppPopup ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'
            }`}
          >
            <button
              onClick={closeWhatsAppPopup}
              className="absolute top-4 right-4 text-gray-900 hover:opacity-70 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6 mx-auto">
              <svg className="w-8 h-8 text-green-500" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.485 3.488"/>
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              Chat met ons via WhatsApp
            </h3>
            <p className="text-gray-900 text-sm text-center mb-6">
              Je wordt doorgestuurd naar WhatsApp Web om direct contact op te nemen.
            </p>
            <div className="flex items-center justify-center gap-2 bg-gray-50 rounded-2xl px-5 py-3 mb-6">
              <MessageCircle className="w-4 h-4 text-green-500" />
              <span className="text-gray-900 font-semibold tracking-wide">+31 85 060 8618</span>
            </div>
            <button
              onClick={() => {
                window.open('https://wa.link/m8pwan', '_blank');
                closeWhatsAppPopup();
              }}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-full transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.485 3.488"/>
              </svg>
              Doorgaan naar WhatsApp
            </button>
            <button
              onClick={closeWhatsAppPopup}
              className="w-full mt-3 text-sm text-gray-900 hover:opacity-70 transition-colors py-2"
            >
              Annuleren
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
