'use client';

import Link from 'next/link';
import WasplekLogo from '@/components/WasplekLogo';
import Image from 'next/image';
import { ShoppingCart, Menu, X, ChevronDown, Check, Phone, MessageCircle, ArrowRight, Truck, ShieldCheck, RotateCcw } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Translations, Locale, useTranslation } from '@/lib/i18n-shared';
import { SERIES, prijs } from '@/lib/kast';

interface HeaderProps {
  translations: Translations;
  locale: Locale;
  /** De laagste prijs per serie, voor in het uitklapmenu "Producten". */
  vanaf?: Partial<Record<string, { prijs: number; was?: number }>>;
  /** De kaart "Stel je eigen combinatie samen" voor in het uitklapmenu (op de server opgebouwd). */
  samenstelKaart?: React.ReactNode;
}

export default function Header({ translations, locale, vanaf = {}, samenstelKaart }: HeaderProps) {
  const { t } = useTranslation(translations);
  const { toggleCart } = useCartStore();
  const items = useCartStore(s => s.items);
  const totalItems = items.reduce((sum, it) => sum + it.quantity, 0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMenuClosing, setIsMenuClosing] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [cartAnimation, setCartAnimation] = useState('');
  const [previousTotalItems, setPreviousTotalItems] = useState(totalItems);
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  // Zonder het taaldeel (/nl, /sv): een vooraf klaargezette pagina kent zijn interne
  // pad, de browser het zichtbare adres. Zo zien beide hetzelfde.
  const pathname = (usePathname() || '/').replace(/^\/(nl|sv)(?=\/|$)/, '') || '/';
  const lastScrollY = useRef(0);
  const productsMenuRef = useRef<HTMLDivElement>(null);
  const [isMegaMenuHovered, setIsMegaMenuHovered] = useState(false);
  const [isProductsLinkHovered, setIsProductsLinkHovered] = useState(false);
  const closeMenuTimeoutRef = useRef<NodeJS.Timeout | null>(null);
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

  const handleMenuClose = () => {
    setIsMenuClosing(true);
    setTimeout(() => {
      setIsMenuOpen(false);
      setIsMenuClosing(false);
    }, 300); // Match animation duration
  };

  // Detect if mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  useEffect(() => { setMounted(true); }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (closeMenuTimeoutRef.current) {
        clearTimeout(closeMenuTimeoutRef.current);
      }
    };
  }, []);
  
  // Only enable scroll effect on homepage
  const isHomepage = pathname === '/';

  // Trigger cart animation when items are added
  useEffect(() => {
    if (totalItems > previousTotalItems) {
      setCartAnimation('animate-cart-shake');
      const timer = setTimeout(() => {
        setCartAnimation('');
      }, 600);
      return () => clearTimeout(timer);
    }
    setPreviousTotalItems(totalItems);
  }, [totalItems, previousTotalItems]);

  // Scroll detection only for mobile homepage
  useEffect(() => {
    if (!isHomepage || !isMobile) return;
    
    const handleScroll = () => {
      setIsScrolled(window.scrollY > window.innerHeight * 0.7);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isHomepage, isMobile]);

  // Desktop: bovenaan een balk over de volle breedte, na een stukje scrollen een zwevende balk
  // (de stijl staat in globals.css onder "Header op desktop").
  const [kopZwevend, setKopZwevend] = useState(false);
  const [kopKlaar, setKopKlaar] = useState(false);
  useEffect(() => {
    let zwevend = window.scrollY > 68;
    setKopZwevend(zwevend);
    // De overgangen gaan pas aan na de eerste tekening, zodat de balk bij het laden niet beweegt.
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => setKopKlaar(true)));
    const bijScrollen = () => {
      // Twee grenzen: omlaag slaat hij om na 68 px, omhoog pas onder 16 px. Zo springt hij
      // rond het omslagpunt niet heen en weer.
      const nieuw = zwevend ? window.scrollY > 16 : window.scrollY > 68;
      if (nieuw === zwevend) return;
      zwevend = nieuw;
      setKopZwevend(nieuw);
      // Het uitklapmenu staat op de plek van de oude vorm; dicht ermee tot de balk stilstaat.
      setIsProductsLinkHovered(false);
      setIsMegaMenuHovered(false);
    };
    window.addEventListener('scroll', bijScrollen, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', bijScrollen);
    };
  }, []);

  // Het uitklapmenu "Producten": open zolang de muis op de link of op het menu staat.
  const menuOpen = isProductsLinkHovered || isMegaMenuHovered;
  const sluitMenu = () => {
    if (closeMenuTimeoutRef.current) {
      clearTimeout(closeMenuTimeoutRef.current);
      closeMenuTimeoutRef.current = null;
    }
    setIsProductsLinkHovered(false);
    setIsMegaMenuHovered(false);
  };
  // Dicht bij een andere pagina en met Escape.
  useEffect(() => {
    setIsProductsLinkHovered(false);
    setIsMegaMenuHovered(false);
  }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const bijToets = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProductsLinkHovered(false);
        setIsMegaMenuHovered(false);
      }
    };
    window.addEventListener('keydown', bijToets);
    return () => window.removeEventListener('keydown', bijToets);
  }, [menuOpen]);

  // Show/hide header based on scroll direction (same for mobile and desktop)
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Always show at top
      if (currentScrollY <= 10) {
        setIsVisible(true);
      } 
      // Show when scrolling up (with small threshold to prevent flickering)
      else if (currentScrollY < lastScrollY.current - 3) {
        setIsVisible(true);
      } 
      // Hide when scrolling down (after 100px threshold)
      else if (currentScrollY > 100 && currentScrollY > lastScrollY.current + 3) {
        setIsVisible(false);
      }
      
      lastScrollY.current = currentScrollY;
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <>
      {/* Mobile Header Wrapper - Announcement Bar + Header move together */}
      <div 
        className="md:hidden fixed top-0 left-0 right-0 z-40"
        style={{
          transform: isVisible ? 'translateY(0)' : 'translateY(-100%)',
          transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
          opacity: isVisible ? 1 : 0
        }}
      >
        {/* App Download Announcement Bar */}
        <div className="bg-gray-700 px-4 h-12 border-b border-gray-700">
          <div className="flex items-center justify-between max-w-md mx-auto h-full">
            {/* App Icon + Info */}
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 flex-shrink-0">
                <div className="w-9 h-9 rounded-xl overflow-hidden shadow-lg">
                  <img 
                    src="/_next/image?url=%2Fkasten%2Fkast-dubbel.jpg&w=128&q=75" 
                    alt="Wasmachinekast" 
                    width={64}
                    height={64}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="flex flex-col">
                <div className="text-xs font-bold text-white">Nieuw: wasmachinekasten</div>
                <div className="text-[10px] text-white">10 jaar garantie</div>
              </div>
            </div>
            
            {/* Download Button */}
            <a 
              href="/wasmachinekasten" 
              className="inline-flex items-center gap-1 px-3 py-0.5 text-white text-xs font-bold rounded-full hover:opacity-90 transition-all duration-200 active:scale-95 shadow-sm"
              style={{ backgroundColor: '#019de7' }}
            >
              Bekijk
            </a>
          </div>
        </div>

        {/* Mobile Header */}
        <div className="bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Mobile Layout */}
            <div className="flex items-center justify-between h-12">
              {/* Left - Logo */}
              <Link href="/" prefetch={true} className="flex items-center">
                <WasplekLogo className="text-2xl" />
              </Link>

              {/* Right - Hamburger Menu and Cart */}
              <div className="flex items-center gap-2">
                {/* Hamburger Menu */}
                <button
                  onClick={() => isMenuOpen ? handleMenuClose() : setIsMenuOpen(true)}
                  className="p-2 w-9 h-9 flex items-center justify-center rounded-full border border-gray-700 hover:border-gray-900 active:scale-95 transition-all"
                  style={{
                    transform: isMenuOpen ? 'rotate(135deg)' : 'rotate(0deg)',
                    transition: 'transform 0.4s cubic-bezier(0.5, 0.02, 0.13, 1.2), border-color 0.2s'
                  }}
                >
                  <div className="relative w-5 h-4">
                    {/* Top bar */}
                    <span 
                      className="absolute left-0 w-full h-0.5 bg-gray-700 rounded-full"
                      style={{
                        top: isMenuOpen ? '50%' : '0%',
                        transform: 'translateY(-50%)',
                        transition: 'top 0.2s ease-in-out'
                      }}
                    />
                    {/* Middle bar */}
                    <span 
                      className="absolute left-0 w-full h-0.5 bg-gray-700 rounded-full"
                      style={{
                        top: '50%',
                        transform: 'translateY(-50%)',
                        opacity: isMenuOpen ? 0 : 1,
                        transition: 'opacity 0.2s ease-in-out'
                      }}
                    />
                    {/* Bottom bar */}
                    <span 
                      className="absolute left-0 w-full h-0.5 bg-gray-700 rounded-full"
                      style={{
                        top: isMenuOpen ? '50%' : '100%',
                        transform: isMenuOpen ? 'translateY(-50%) rotate(90deg)' : 'translateY(-50%) rotate(0deg)',
                        transition: 'top 0.2s ease-in-out, transform 0.4s cubic-bezier(0.5, 0.02, 0.13, 1.2) 0.2s'
                      }}
                    />
                  </div>
                </button>

                {/* Cart */}
                <button
                  onClick={toggleCart}
                  className={`relative p-2 w-9 h-9 flex items-center justify-center rounded-full border border-gray-700 hover:border-gray-900 active:scale-95 transition-all ${cartAnimation} text-gray-900 hover:text-gray-900`}
                >
                  <ShoppingCart className="h-5 w-5" />
                  {mounted && totalItems > 0 && (
                    <span suppressHydrationWarning className="absolute -top-0.5 -right-0.5 text-white text-[10px] rounded-full h-4 w-4 flex items-center justify-center font-semibold" style={{ backgroundColor: '#ff6b35' }}>
                      {totalItems}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Desktop Header - Always Visible */}
      <div
        className="kop hidden md:block fixed top-0 left-0 right-0 z-50"
        data-klaar={kopKlaar ? '' : undefined}
        data-zwevend={kopZwevend ? '' : undefined}
      >
        {/* Bovenaan een balk over de volle breedte; gescrold een zwevende balk (zie globals.css) */}
        <header 
          className="kopbalk backdrop-blur-xl overflow-hidden"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
        >
        <div className="kopinhoud relative overflow-visible">
          {/* Desktop Layout */}
          <div className="hidden md:flex items-center justify-between h-full gap-8">
          {/* Left - Logo + Phone */}
          <div className="flex items-center gap-5 flex-shrink-0">
            <Link href="/" prefetch={true} className="flex items-center">
            <WasplekLogo variant="licht" className="koplogo" />
          </Link>
            <button
              onClick={openContactPopup}
              className="flex items-center gap-1.5 text-white hover:text-white/80 transition-colors text-sm font-medium cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>085 060 8618</span>
            </button>
          </div>
          {/* Right Menu */}
          <div className="flex items-center justify-end space-x-6">
            <nav className="hidden md:flex space-x-6">
              {/* Products mega menu */}
              <div 
                ref={productsMenuRef}
                className="relative group z-[60]"
                onMouseEnter={() => {
                  if (closeMenuTimeoutRef.current) {
                    clearTimeout(closeMenuTimeoutRef.current);
                    closeMenuTimeoutRef.current = null;
                  }
                  setIsProductsLinkHovered(true);
                }}
                onMouseLeave={(e) => {
                  const relatedTarget = e.relatedTarget as HTMLElement;
                  if (relatedTarget && relatedTarget.closest('[data-mega-menu]')) return;
                  closeMenuTimeoutRef.current = setTimeout(() => {
                    if (!isMegaMenuHovered) setIsProductsLinkHovered(false);
                    closeMenuTimeoutRef.current = null;
                  }, 150);
                }}
              >
                <Link href="/wasmachinekasten" prefetch={true} aria-haspopup="true" aria-expanded={menuOpen} className="flex items-center space-x-1 font-medium transition-colors text-white hover:opacity-80">
                  <span>{t('nav.products') || 'Producten'}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform text-white ${(isProductsLinkHovered || isMegaMenuHovered) ? 'rotate-180' : ''}`} />
                </Link>
                <div 
                  className="absolute left-0 right-0 z-[61] pointer-events-auto"
                  style={{ top: '100%', height: '32px', marginTop: '-4px' }}
                  onMouseEnter={() => {
                    if (closeMenuTimeoutRef.current) { clearTimeout(closeMenuTimeoutRef.current); closeMenuTimeoutRef.current = null; }
                    setIsProductsLinkHovered(true);
                    setIsMegaMenuHovered(true);
                  }}
                  onMouseLeave={(e) => {
                    const relatedTarget = e.relatedTarget as HTMLElement;
                    if (!relatedTarget || !relatedTarget.closest('[data-mega-menu]')) {
                      closeMenuTimeoutRef.current = setTimeout(() => {
                        if (!isMegaMenuHovered) setIsProductsLinkHovered(false);
                        closeMenuTimeoutRef.current = null;
                      }, 100);
                    }
                  }}
                />
              </div>
              <button 
                onClick={() => {
                  const whatsappUrl = 'https://wa.link/m8pwan';
                  window.open(whatsappUrl, '_blank');
                }}
                className="font-medium transition-colors text-white hover:opacity-80"
              >
                {t('common.contactUs')}
              </button>
              {/* Op tablet is de balk te smal voor deze link; daar staat hij in het uitklapmenu. */}
              <Link href="/samenstellen" prefetch={true} className="hidden lg:inline font-medium whitespace-nowrap transition-colors text-white hover:opacity-80">
                Zelf samenstellen
              </Link>
              {/* Alleen op een breed scherm; anders staat hij in het uitklapmenu en de footer. */}
              <Link href="/advies" prefetch={true} className="hidden xl:inline font-medium transition-colors text-white hover:opacity-80">
                Advies
              </Link>
              <Link href="/zakelijk" className="font-medium transition-colors text-white hover:opacity-80">
                B2B
              </Link>
            </nav>
            
            {/* Cart Button */}
            <button
              onClick={toggleCart}
              className={`relative p-2 transition-all duration-200 hover:scale-110 active:scale-95 active:rotate-12 ${cartAnimation} text-white hover:opacity-80`}
            >
              <ShoppingCart className="h-6 w-6 transition-transform duration-200" />
              {mounted && totalItems > 0 && (
                <span suppressHydrationWarning className="absolute -top-1 -right-1 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center" style={{ backgroundColor: '#ff6b35' }}>
                  {totalItems}
                </span>
              )}
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => isMenuOpen ? handleMenuClose() : setIsMenuOpen(true)}
              className="md:hidden p-2 transition-colors text-gray-900 hover:text-gray-900"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
        </div>

        
        </header>
      </div>

      {/* Uitklapmenu "Producten": de drie series met de kast en de vanaf-prijs, en de kaart van de
          samensteller. Het menu is even breed als de zwevende balk en hangt er gecentreerd onder
          (de stijl en de animatie staan in globals.css onder "Uitklapmenu van de header"). */}
      <div className="kopmenu-waas hidden md:block" data-open={menuOpen ? '' : undefined} aria-hidden="true" />
      <div
        data-mega-menu
        data-open={menuOpen ? '' : undefined}
        className="kopmenu hidden md:block"
        style={{ top: kopZwevend ? 82 : 74 }}
        onMouseEnter={() => {
          if (closeMenuTimeoutRef.current) {
            clearTimeout(closeMenuTimeoutRef.current);
            closeMenuTimeoutRef.current = null;
          }
          setIsMegaMenuHovered(true);
          setIsProductsLinkHovered(true);
        }}
        onMouseLeave={(e) => {
          const relatedTarget = e.relatedTarget as Node | null;
          // Terug naar de link "Producten": dan blijft het menu open.
          if (relatedTarget instanceof Node && productsMenuRef.current?.contains(relatedTarget)) return;
          closeMenuTimeoutRef.current = setTimeout(() => {
            setIsMegaMenuHovered(false);
            setIsProductsLinkHovered(false);
            closeMenuTimeoutRef.current = null;
          }, 150);
        }}
      >
        <div className="bg-white rounded-[28px] p-3 lg:p-4 shadow-[0_28px_60px_-24px_rgba(0,0,0,0.45)]">
          <div className="grid grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.15fr)] gap-3">
            {SERIES.map(({ slug, titel, label, uitsnede }, index) => {
              const prijsVanaf = vanaf[slug]?.prijs;
              return (
                <Link
                  key={slug}
                  href={`/wasmachinekasten/${slug}`}
                  prefetch={true}
                  onClick={sluitMenu}
                  tabIndex={menuOpen ? 0 : -1}
                  className="kopmenu-stap group relative flex flex-col rounded-2xl overflow-hidden p-4"
                  style={{ backgroundColor: '#e6eeeb', animationDelay: `${index * 45}ms` }}
                >
                  {/* Wolkvorm achter de kast */}
                  <span className="absolute rounded-full aspect-square w-[92%] -right-[34%] -top-[26%]" style={{ backgroundColor: '#d3dfdb' }} aria-hidden="true" />
                  <span className="relative flex-1 min-h-[9rem] flex items-end justify-center">
                    <Image
                      src={uitsnede}
                      alt=""
                      width={240}
                      height={348}
                      className="h-36 w-auto object-contain drop-shadow-lg origin-bottom transition-transform duration-500! group-hover:scale-[1.06]"
                    />
                  </span>
                  <span className="relative mt-3 flex items-end justify-between gap-2">
                    <span>
                      <span className="flex items-center gap-1 font-bold text-gray-900 leading-tight">
                        {titel}
                        <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 transition-all duration-300! group-hover:opacity-100 group-hover:translate-x-0" />
                      </span>
                      <span className="block text-xs text-gray-900">{label}</span>
                    </span>
                    {prijsVanaf !== undefined && (
                      <span className="text-right text-[11px] text-gray-900 leading-tight">
                        vanaf
                        <span className="block text-sm font-bold text-gray-900">{prijs(prijsVanaf)}</span>
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
            {samenstelKaart && (
              <div className="kopmenu-stap hidden lg:block" style={{ animationDelay: '135ms' }} onClick={sluitMenu}>
                {samenstelKaart}
              </div>
            )}
          </div>

          <div className="kopmenu-stap flex items-center justify-between gap-4 px-2 pt-3 lg:pt-4 pb-1" style={{ animationDelay: '180ms' }}>
            <div className="flex items-center gap-5">
              <Link href="/wasmachinekasten" prefetch={true} onClick={sluitMenu} tabIndex={menuOpen ? 0 : -1} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                Bekijk alle wasmachinekasten
                <ArrowRight className="w-4 h-4 transition-transform duration-300! group-hover:translate-x-1" />
              </Link>
              {/* Op tablet staat de kaart van de samensteller er niet bij; dan deze link */}
              <Link href="/samenstellen" prefetch={true} onClick={sluitMenu} tabIndex={menuOpen ? 0 : -1} className="lg:hidden text-sm font-semibold text-gray-900">
                Zelf samenstellen
              </Link>
            </div>
            <ul className="hidden lg:flex items-center gap-5 text-xs text-gray-900">
              <li className="flex items-center gap-1.5"><Truck className="w-3.5 h-3.5" />Levertijd 5–10 werkdagen</li>
              <li className="flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" />10 jaar garantie</li>
              <li className="flex items-center gap-1.5"><RotateCcw className="w-3.5 h-3.5" />30 dagen retour</li>
            </ul>
          </div>
        </div>
      </div>

    {/* Mobile Menu Overlay - Slides under header */}
    {isMenuOpen && (
      <>
        {/* Backdrop overlay - closes menu on click */}
        <div 
          className="md:hidden fixed inset-0 z-[44] bg-black/20"
          onClick={handleMenuClose}
          style={{
            top: isVisible ? '96px' : '0px',
          }}
        />
        <div 
          className="md:hidden fixed left-0 right-0 z-[45] bg-white shadow-lg overflow-y-auto"
          style={{
            top: isVisible ? '96px' : '0px', // 48px announcement bar + 48px header when visible
            bottom: '0',
            animation: isMenuClosing 
              ? 'slideOutRight 0.3s ease-in forwards' 
              : 'slideInRight 0.3s ease-out forwards',
            transition: 'top 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
          }}
          onClick={(e) => {
            // Prevent closing when clicking inside the menu
            e.stopPropagation();
          }}
        >
            <div className="flex flex-col h-full">
              {/* Menu Content */}
              <div className="flex-1 p-6 bg-white">
                {/* Navigation Links */}
                <div className="space-y-3">
                  <Link 
                    href="/wasmachinekasten" prefetch={true} 
                    className="flex items-center text-gray-900 hover:text-[#d6a99e] hover:bg-gray-50 transition-colors py-4 px-4 rounded-lg text-lg font-semibold border-b border-gray-100 last:border-b-0"
                    onClick={handleMenuClose}
                  >
                    Alle wasmachinekasten
                  </Link>
                  {[['dubbel', 'Dubbel-serie'], ['stapel', 'Stapel-serie'], ['enkel', 'Enkel-serie']].map(([slug, naam]) => (
                    <Link 
                      key={slug}
                      href={`/wasmachinekasten/${slug}`} prefetch={true} 
                      className="flex items-center text-gray-900 hover:text-[#d6a99e] hover:bg-gray-50 transition-colors py-4 px-4 rounded-lg text-lg font-semibold border-b border-gray-100 last:border-b-0"
                      onClick={handleMenuClose}
                    >
                      {naam}
                    </Link>
                  ))}
                  <Link 
                    href="/samenstellen" prefetch={true}
                    className="flex items-center text-gray-900 hover:text-[#d6a99e] hover:bg-gray-50 transition-colors py-4 px-4 rounded-lg text-lg font-semibold border-b border-gray-100 last:border-b-0"
                    onClick={handleMenuClose}
                  >
                    Zelf samenstellen
                  </Link>
                  <Link 
                    href="/advies" 
                    className="flex items-center text-gray-900 hover:text-[#d6a99e] hover:bg-gray-50 transition-colors py-4 px-4 rounded-lg text-lg font-semibold border-b border-gray-100"
                    onClick={handleMenuClose}
                  >
                    Advies
                  </Link>
                  <Link 
                    href="/over-ons" 
                    className="flex items-center text-gray-900 hover:text-[#d6a99e] hover:bg-gray-50 transition-colors py-4 px-4 rounded-lg text-lg font-semibold border-b border-gray-100 last:border-b-0"
                    onClick={handleMenuClose}
                  >
                    {t('common.aboutUs')}
                  </Link>
                  <Link 
                    href="/zakelijk" 
                    className="flex items-center text-gray-900 hover:text-[#d6a99e] hover:bg-gray-50 transition-colors py-4 px-4 rounded-lg text-lg font-semibold border-b border-gray-100 last:border-b-0"
                    onClick={handleMenuClose}
                  >
                    B2B
                  </Link>
                </div>

                {/* Heb je nog vragen? — Telefoon Widget */}
                <div className="mt-6 mx-1">
                  <button
                    onClick={openContactPopup}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-200 hover:border-gray-300 hover:bg-gray-100 transition-all w-full text-left"
                  >
                    <div className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 text-white" style={{ backgroundColor: '#292f3e' }}>
                      <Phone className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-base font-bold text-gray-900">Heb je nog vragen?</p>
                      <p className="text-sm text-gray-900">Ma t/m vr · 09:00 – 18:00</p>
                    </div>
                    <div className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-black text-white text-sm font-bold flex-shrink-0">
                      <Phone className="w-3.5 h-3.5" />
                      Bel ons
                    </div>
                  </button>
                </div>

              </div>
              
              {/* Footer with Trustpilot */}
              <div className="p-6 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-center py-2">
                  <img src="/trustpilot-logo-zwart.png" alt="Trustpilot" width={485} height={120} className="h-6 w-auto" />
                </div>
              </div>
            </div>
      </div>
      </>
    )}
      {/* Contact Popup */}
      {contactPopupRendered && (
        <div
          className={`fixed inset-0 z-[70] flex items-center justify-center transition-opacity duration-300 ${
            showContactPopup ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={closeContactPopup}
          />
          <div
            className={`relative bg-white rounded-3xl shadow-2xl w-full max-w-sm mx-4 p-8 transition-all duration-300 ${
              showContactPopup ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'
            }`}
          >
            <button
              onClick={closeContactPopup}
              className="absolute top-4 right-4 text-gray-900 hover:opacity-70 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-6 mx-auto">
              <Phone className="w-7 h-7 text-gray-900" />
            </div>

            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              Neem contact op
            </h3>
            <p className="text-gray-900 text-sm text-center mb-6">
              Bel ons direct of chat via WhatsApp.
            </p>

            <div className="space-y-3">
              <a
                href="tel:+31850608618"
                className="w-full bg-gray-900 hover:bg-gray-800 text-white font-semibold py-3 px-6 rounded-full transition-colors duration-200 flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" />
                085 060 8618
              </a>

              <button
                onClick={() => {
                  window.open('https://wa.link/m8pwan', '_blank');
                  closeContactPopup();
                }}
                className="w-full bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-full transition-colors duration-200 flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.485 3.488"/>
                </svg>
                WhatsApp
              </button>
            </div>

            <button
              onClick={closeContactPopup}
              className="w-full mt-3 text-sm text-gray-900 hover:opacity-70 transition-colors py-2"
            >
              Annuleren
            </button>
          </div>
        </div>
    )}
    </>
  );
}

