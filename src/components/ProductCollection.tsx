'use client';

import Link from 'next/link';
import { CheckCircle, Truck, Shield, ArrowRight } from 'lucide-react';
import { Product } from '@/types';
import { videoOverridesByHandle, videoOverridesById, videoOverridesByIndex, videoOverridesByTag } from '@/data/videoOverrides';
import { useCartStore } from '@/store/useCartStore';
import React, { useEffect, useRef, useState } from 'react';
import { Translations, Locale, useTranslation } from '@/lib/i18n-shared';
import Image from 'next/image';
import { isVariantAvailable, productHasStock } from '@/lib/variantSelection';
import SoldOutStripe from '@/components/SoldOutStripe';
import { optimizedSrc, optimizedSrcSet } from '@/lib/optimizedImage';
import { isKast, prijs, uitsnedeVoor } from '@/lib/kast';
import SamenstelKaart from '@/components/SamenstelKaart';

interface ProductCollectionProps {
  title: string;
  titleNode?: React.ReactNode;
  subtitle?: string;
  products: Product[];
  showTitle?: boolean;
  translations?: Translations;
  locale?: Locale;
  id?: string;
  showARBlock?: boolean;
  /** De hoeveelste kaart de kaart "Stel je eigen combinatie samen" wordt (1 = eerste). Weglaten = geen. */
  samenstelPlek?: number;
}

export default function ProductCollection({ title, titleNode, subtitle, products, showTitle = true, translations, locale, id, showARBlock = false, samenstelPlek }: ProductCollectionProps) {
  // De kaart naar de samensteller, in dezelfde maat als de productkaarten eromheen.
  const samenstelKaart = (
    <div className="flex-shrink-0 w-72 md:w-auto md:h-full flex flex-col">
      <SamenstelKaart formaat="hoog" className="h-full" />
    </div>
  );
  const { t } = translations && locale ? useTranslation(translations) : { t: (key: string) => key };
  const { addItem } = useCartStore();
  const [visibleProductIndex, setVisibleProductIndex] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const productRefs = useRef<(HTMLDivElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const formatPrice = (price: number) => {
    return `€ ${price.toFixed(0)}`;
  };

  const getDiscountPercentage = (price: number) => {
    const originalPrice = price * 1.2;
    return Math.round(((originalPrice - price) / originalPrice) * 100);
  };

  const getProductFeatures = (product: Product) => {
    const features = [
      { icon: CheckCircle, text: "Volledig aanpasbaar" },
      { icon: Shield, text: "Perfect voor elk seizoen" },
      { icon: Truck, text: "Volledig comfort" },
      { icon: Shield, text: "Ergonomische ondersteuning" }
    ];
    return features.slice(0, 3);
  };

  // Intersection Observer voor video auto-play op mobiel
  useEffect(() => {
    if (!isMounted) return;
    const isMobile = window.innerWidth < 768;
    if (!isMobile) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let mostVisibleIndex = 0;
        let maxIntersectionRatio = 0;

        entries.forEach((entry) => {
          const index = parseInt(entry.target.getAttribute('data-index') || '0');
          if (entry.intersectionRatio > maxIntersectionRatio) {
            maxIntersectionRatio = entry.intersectionRatio;
            mostVisibleIndex = index;
          }
        });

        // Update visible product and control videos
        if (maxIntersectionRatio > 0.5) { // Only if more than 50% visible
          setVisibleProductIndex(mostVisibleIndex);
          
          // Stop all videos first
          videoRefs.current.forEach((video, index) => {
            if (video) {
              video.pause();
              video.currentTime = 0;
            }
          });

          // Play video of most visible product
          const visibleVideo = videoRefs.current[mostVisibleIndex];
          if (visibleVideo) {
            visibleVideo.play().catch(console.error);
          }
        }
      },
      {
        threshold: [0, 0.25, 0.5, 0.75, 1],
        rootMargin: '-20% 0px -20% 0px' // Only trigger when well in view
      }
    );

    // Observe all product elements
    productRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [products, isMounted]);

  return (
    <section id={id} className="pt-6 pb-4 md:pb-8 relative rounded-3xl overflow-hidden" style={{ backgroundColor: '#f6f7f5' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header - Desktronic Style */}
        <div className="flex items-start justify-between mb-8">
          <div className="flex-1">
            {showTitle && (
              titleNode ? titleNode : (
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                {title}
              </h2>
              )
            )}
            {subtitle && (
              <p className="text-lg text-gray-900">
                {subtitle}
              </p>
            )}
          </div>
          
          <Link 
            href="/wasmachinekasten" 
            className="hidden md:flex items-center text-gray-900 font-medium text-sm mt-2"
          >
            <span className="mr-2">Bekijk de hele collectie</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Products Grid - Horizontal Scroll on Mobile */}
        <div className={`flex overflow-x-auto gap-4 md:grid ${showARBlock ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-2 lg:grid-cols-4'} md:overflow-visible pb-4 md:items-stretch`}>
          {products.map((product, index) => {
            const isDeskProProduct = product.handle?.toLowerCase().includes('deskpro') ||
                                     product.handle?.toLowerCase().includes('desk-pro') ||
                                     product.name?.toLowerCase().includes('deskpro') ||
                                     product.name?.toLowerCase().includes('desk-pro');
            const isDeskOneProduct = (product.isDeskOne || product.handle?.toLowerCase().includes('deskone')) && !isDeskProProduct;
            const isSeatProProduct = product.isSeatPro || product.handle?.toLowerCase().includes('seatpro');
            // Vaste "vanaf"-startprijzen voor DeskOne, DeskPro en SeatPro (zelfde als productpagina/feed)
            const adjustedPrice = isDeskOneProduct ? 179 : isDeskProProduct ? 179 : isSeatProProduct ? 229 : product.price;
            const discountPercentage = getDiscountPercentage(adjustedPrice);
            // Use compareAtPrice only if it's higher than adjustedPrice (some products have incorrect compareAtPrice)
            const originalPrice = (product.compareAtPrice && product.compareAtPrice > adjustedPrice)
              ? product.compareAtPrice
              : adjustedPrice * 1.2;
            // Per-product hover video overrides (handle > id > tag > index)
            const getVideoByTag = () => {
              if (product.tags) {
                for (const tag of product.tags) {
                  if (videoOverridesByTag[tag]) {
                    return videoOverridesByTag[tag];
                  }
                }
              }
              return null;
            };

            const overrideVideo =
              (product.handle && videoOverridesByHandle[product.handle]) ||
              videoOverridesById[product.id] ||
              getVideoByTag() ||
              // De video's per plek op de kaart zijn van de bureaus en stoelen; niet bij een kast.
              (isKast(product) ? undefined : videoOverridesByIndex[index]);

            // Use real product id so PDP resolves the correct item
            const productPath = product.handle ? product.handle : encodeURIComponent(product.id);
            
            // Check if this is a DeskPro (needed for App Store icon)
            const isDeskPro = product.handle?.toLowerCase().includes('deskpro') ||
                              product.handle?.toLowerCase().includes('desk-pro') ||
                              product.name?.toLowerCase().includes('deskpro') ||
                              product.name?.toLowerCase().includes('desk-pro');

            const isDeskOneCard = product.isDeskOne || product.handle?.toLowerCase().includes('deskone');
            const isSeatProCard = product.isSeatPro || product.handle?.toLowerCase().includes('seatpro');
            // Kasten: korte naam ("Dubbel 2.0 +"), de echte prijs met centen, en alleen een
            // doorgestreepte prijs en kortingslabel als er werkelijk een hogere van-prijs is.
            const kast = isKast(product) ? product.kast : null;
            const hasRealDiscount = !!product.compareAtPrice && product.compareAtPrice > adjustedPrice;
            const showWasPrice = kast ? hasRealDiscount : true;
            const displayName = kast
              ? `${kast.serie} ${kast.model}${kast.plus ? ' +' : ''}`
              : isDeskPro ? 'DeskPro' : isDeskOneCard ? 'DeskOne' : isSeatProCard ? 'SeatPro' : product.name;
            
            // Get current product image based on selected variants
            const getCurrentProductImage = () => {
              // Check if this is a DeskOne bureau
              const isDeskOne = product.isDeskOne || 
                                product.handle === 'deskone-bureau' ||
                                product.name?.toLowerCase().includes('deskone');
              
              // Check if this is a SeatPro
              const isSeatPro = product.isSeatPro || 
                                product.handle?.toLowerCase().includes('seatpro') ||
                                product.name?.toLowerCase().includes('seatpro');
              
              // Check if this is a Monitor Arm
              const isMonitorArm = product.handle?.toLowerCase().includes('monitor') && 
                                   product.handle?.toLowerCase().includes('arm') ||
                                   product.name?.toLowerCase().includes('monitor arm') ||
                                   product.name?.toLowerCase().includes('monitorarm');
              
              // For other products, use normal image logic
              if (!product.variants) {
                return product.image;
              }
              
              const meaningfulOptions = product.options?.filter((option: any) => {
                return !(option.name === 'Title' && option.values.length === 1 && option.values[0] === 'Default Title');
              }) || [];
              
              if (meaningfulOptions.length === 0) {
                return product.image;
              }
              
              // Find variant that matches ALL selected options
              const matchingVariant = product.variants.find((variant: any) => {
                if (!variant.selectedOptions) return false;
                
                // Check if this variant matches all our selected options
                return meaningfulOptions.every((option: any) => {
                  const selectedValue = selectedVariants[`${product.id}-${option.name}`] || option.values[0];
                  return variant.selectedOptions.some((so: any) => 
                    so.name === option.name && so.value === selectedValue
                  );
                });
              });
              
              return matchingVariant?.imageUrl || product.image;
            };
            
            const currentImage = getCurrentProductImage();
            // De kast los van de kamer, precies even groot als de foto (als die er is).
            const uitsnede = isKast(product) ? uitsnedeVoor(currentImage) : undefined;
            
            return (
              <React.Fragment key={product.id}>
              {samenstelPlek === index + 1 && samenstelKaart}
              <div 
                ref={(el) => { productRefs.current[index] = el; }}
                data-index={index}
                className="flex-shrink-0 w-72 md:w-auto md:h-full flex flex-col"
              >
                <div className="rounded-3xl p-4 relative h-full flex flex-col" style={{ backgroundColor: '#ffffff' }}>
                  {/* Price - Top Right of Card */}
                  <div className="absolute top-4 right-4 z-10">
                    {kast ? (
                      <div className="flex flex-col items-end leading-tight">
                        <span className="text-xl font-bold" style={{ color: '#ff6b35' }}>
                          {prijs(adjustedPrice)}
                        </span>
                        {showWasPrice && (
                          <span className="text-sm text-gray-900 line-through">
                            {prijs(originalPrice)}
                          </span>
                        )}
                      </div>
                    ) : (
                    <div className="flex items-baseline space-x-2">
                      <span className="text-xl font-bold" style={{ color: '#ff6b35' }}>
                        {formatPrice(adjustedPrice)}
                      </span>
                      <span className="text-sm text-gray-900 line-through">
                        {formatPrice(originalPrice)}
                      </span>
                    </div>
                    )}
                  </div>
                <Link href={`/products/${productPath}`} prefetch={true} className="group block flex-1 flex flex-col">
                  {/* Product Name - Above Image */}
                  <h3 
                    className="text-lg font-bold text-gray-900 leading-tight mb-2 pr-24"
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 1,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      wordBreak: 'normal',
                      overflowWrap: 'normal',
                      textOverflow: 'clip',
                    }}
                  >
                    {displayName}
                  </h3>
                  
                  {/* De afmeting van de kast */}
                  <div className="flex items-center mb-3 h-5 pr-24">
                    {kast && <span className="text-sm font-medium text-gray-900">{kast.afmeting}</span>}
                  </div>
                  
                  {/* Product Media - Image default; video on hover if available */}
                  <div className="foto-laadt relative bg-[#f7f7f7] rounded-2xl overflow-hidden" style={{ height: '280px' }}>
                    {/* Kortingslabel: het percentage volgt de doorgestreepte prijs rechtsboven op de kaart */}
                    <div className="absolute top-3 left-3 z-10">
                      {productHasStock(product) ? (
                        showWasPrice ? (
                          <span className="inline-block rounded-full text-white text-xs font-bold px-3 py-1" style={{ backgroundColor: '#292f3e' }}>
                            −{Math.round(((originalPrice - adjustedPrice) / originalPrice) * 100)}%
                          </span>
                        ) : null
                      ) : (
                        <span className="inline-block rounded-full bg-gray-900 text-white text-xs font-semibold px-3 py-1">Uitverkocht</span>
                      )}
                    </div>
                    {/* Image (default state) */}
                    <img
                      src={optimizedSrc(currentImage, 640)}
                      srcSet={optimizedSrcSet(currentImage, [384, 640, 828])}
                      sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 288px"
                      alt={product.name}
                      className={`w-full h-full object-cover ${
                        uitsnede
                          ? 'transition-opacity duration-500! ease-in-out group-hover:opacity-0 group-hover:delay-100'
                          : `transition-all duration-500 ${overrideVideo || product.videoUrl ? 'group-hover:opacity-0' : 'group-hover:scale-105'}`
                      }`}
                      loading="lazy"
                      decoding="async"
                    />
                    {/* Bij aanwijzen vervaagt de kamer en blijft alleen de kast staan. De uitsnede
                        ligt precies over de foto: hij verschijnt eerst (onzichtbaar, want gelijk
                        aan de foto), daarna vervaagt de foto eronder. Bij weggaan andersom. */}
                    {uitsnede && (
                      <img
                        src={optimizedSrc(uitsnede, 640)}
                        srcSet={optimizedSrcSet(uitsnede, [384, 640, 828])}
                        sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 288px"
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-0 transition-opacity duration-150! delay-500 group-hover:opacity-100 group-hover:delay-0"
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                    {/* Video (only if available) */}
                    { (overrideVideo || product.videoUrl) && (
                      <video
                        ref={(el) => { videoRefs.current[index] = el; }}
                        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                          isMounted && window.innerWidth < 768 
                            ? (visibleProductIndex === index ? 'opacity-100' : 'opacity-0')
                            : 'opacity-0 group-hover:opacity-100'
                        }`}
                        src={overrideVideo || product.videoUrl!}
                        muted
                        loop
                        playsInline
                        preload="none"
                        poster={product.videoPoster || undefined}
                        onMouseEnter={(e) => {
                          if (isMounted && window.innerWidth >= 768) {
                            (e.currentTarget as HTMLVideoElement).play();
                          }
                        }}
                      />
                    )}
                  </div>
                
                {/* Product Info - Below Image (No Card) */}
                <div className="space-y-2">
                  {/* Product Description (clamp to 1 line) */}
                  <p
                    className="text-gray-900 text-sm leading-relaxed"
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 1,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {product.description}
                  </p>

                </div>
                </Link>
                
                {/* Product Variants - Bottom (colors, monitor arms, leg colors, etc.) - Outside Link to prevent video trigger */}
                {(() => {
                  // Find meaningful options (not just 'Title: Default Title')
                  const meaningfulOptions = product.options?.filter((option: any) => {
                    return !(option.name === 'Title' && option.values.length === 1 && option.values[0] === 'Default Title');
                  }) || [];

                  if (meaningfulOptions.length === 0) {
                    return null;
                  }

                  // For bureaus, prioritize showing leg color alongside other options
                  const isDesk = product.name.toLowerCase().includes('bureau') || 
                                 product.category?.toLowerCase().includes('bureau') ||
                                 product.tags?.some((tag: string) => tag.toLowerCase().includes('bureau'));
                  
                  let optionsToDisplay = meaningfulOptions;
                  
                  if (isDesk && meaningfulOptions.length > 1) {
                    // For desks, try to show leg color + one other option
                    const legColorOption = meaningfulOptions.find((option: any) => 
                      option.name.toLowerCase().includes('leg') && option.name.toLowerCase().includes('color')
                    );
                    const otherOption = meaningfulOptions.find((option: any) => 
                      !option.name.toLowerCase().includes('leg')
                    );
                    
                    if (legColorOption && otherOption) {
                      optionsToDisplay = [otherOption, legColorOption]; // Show main option first, then leg color
                    } else {
                      optionsToDisplay = meaningfulOptions.slice(0, 2); // Show first 2 options
                    }
                  } else {
                    // For non-desks, show the first meaningful option
                    optionsToDisplay = [meaningfulOptions[0]];
                  }

                  if (optionsToDisplay.length === 0) {
                    return null;
                  }

                  // Color mapping (same as in product detail page)
                  const colorMap: Record<string, string> = {
                    'Wit': '#FFFFFF',
                    'Antraciet': '#3F4245',
                    'Zwart': '#000000',
                    'Grijs': '#6B7280',
                    'Gray': '#6B7280',
                    'Black': '#000000',
                    'White': '#FFFFFF',
                    'Eiken': '#C4915C',
                    'Walnoot': '#5D4E37',
                    'Beige': '#F5DEB3',
                    'Bruin': '#8B4513',
                    'Groen': '#4A5F4E',
                    'Blauw': '#3B82F6',
                    'Roze': '#FFC0CB'
                  };

                  // Flatten all option values into a single array with max 5 items
                  const allOptionValues: Array<{
                    optionName: string,
                    value: string,
                    isColorOption: boolean,
                    isEnkelDubbelOption: boolean
                  }> = [];
                  
                  optionsToDisplay.forEach((option: any) => {
                    const lowerName = option.name.toLowerCase();
                    const isColorOption = lowerName.includes('kleur') || lowerName.includes('color');
                    const isEnkelDubbelOption = option.values.some((val: string) => 
                      val.toLowerCase().includes('enkel') || val.toLowerCase().includes('dubbel')
                    );
                    
                    option.values.forEach((value: string) => {
                      allOptionValues.push({
                        optionName: option.name,
                        value,
                        isColorOption,
                        isEnkelDubbelOption
                      });
                    });
                  });
                  
                  // Show only first 5 items total, always show +10 if there are more than 5
                  const itemsToShow = allOptionValues.slice(0, 5);
                  const hasMoreItems = allOptionValues.length > 5;
                  
                  const handleVariantClick = (optionName: string, optionValue: string) => {
                    setSelectedVariants(prev => ({
                      ...prev,
                      [`${product.id}-${optionName}`]: optionValue
                    }));
                  };

                  return (
                    <div className="flex items-center space-x-2 pt-1">
                      <div className="flex space-x-1">
                        {itemsToShow.map((item, itemIndex) => {
                          const currentValue = selectedVariants[`${product.id}-${item.optionName}`] || 
                            optionsToDisplay.find((opt: any) => opt.name === item.optionName)?.values[0];
                          const isSelected = currentValue === item.value;
                          
                          if (item.isColorOption) {
                            const bgColor = colorMap[item.value] || '#E5E7EB';
                            // Kleur die in geen enkele leverbare uitvoering meer zit: rode streep erdoor.
                            // (Is het hele product op, dan zegt het label 'Uitverkocht' dat al.)
                            const colorSoldOut = productHasStock(product) && !(product.variants || []).some((v: any) =>
                              isVariantAvailable(v) && v.selectedOptions?.some((o: any) => o.name === item.optionName && o.value === item.value)
                            );
                            return (
                              <button
                                key={itemIndex}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleVariantClick(item.optionName, item.value);
                                }}
                                className={`relative w-5 h-5 rounded-full border-2 cursor-pointer hover:border-gray-600 transition-all ${
                                  colorSoldOut ? 'border-red-300' : isSelected ? 'border-gray-900 scale-110' : 'border-gray-300'
                                }`}
                                style={{ backgroundColor: bgColor }}
                                title={colorSoldOut ? `${item.optionName}: ${item.value} — niet op voorraad` : `${item.optionName}: ${item.value}`}
                              >
                                {colorSoldOut && <SoldOutStripe thickness={2} />}
                              </button>
                            );
                          } else if (item.isEnkelDubbelOption) {
                            // Special circles for enkel/dubbel monitor arm options
                            const isEnkel = item.value.toLowerCase().includes('enkel');
                            return (
                              <button
                                key={itemIndex}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleVariantClick(item.optionName, item.value);
                                }}
                                className={`relative w-5 h-5 rounded-full border-2 cursor-pointer hover:border-gray-600 transition-all overflow-hidden ${
                                  isSelected ? 'border-gray-900 scale-110' : 'border-gray-300'
                                }`}
                                title={`${item.optionName}: ${item.value}`}
                              >
                                {isEnkel ? (
                                  // Enkel: half wit, half zwart (vertical split)
                                  <>
                                    <div className="absolute inset-0 bg-white"></div>
                                    <div className="absolute top-0 right-0 w-1/2 h-full bg-black"></div>
                                  </>
                                ) : (
                                  // Dubbel: more black to show it's "double"
                                  <>
                                    <div className="absolute inset-0 bg-black"></div>
                                    <div className="absolute top-0 left-0 w-1/3 h-full bg-white"></div>
                                  </>
                                )}
                              </button>
                            );
                          } else {
                            // For other non-color options, show small circles with first letter
                            return (
                              <button
                                key={itemIndex}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleVariantClick(item.optionName, item.value);
                                }}
                                className={`w-5 h-5 rounded-full border-2 cursor-pointer hover:border-gray-600 transition-all flex items-center justify-center text-xs font-bold ${
                                  isSelected ? 'border-gray-900 bg-gray-900 text-white scale-110' : 'border-gray-300 bg-white text-gray-900'
                                }`}
                                title={`${item.optionName}: ${item.value}`}
                              >
                                {item.value.charAt(0).toUpperCase()}
                              </button>
                            );
                          }
                        })}
                      </div>
                      {hasMoreItems && (
                        <span className="text-xs text-gray-900 font-medium">+10</span>
                      )}
                    </div>
                  );
                })()}
                
                </div>
              </div>
              </React.Fragment>
            );
          })}
          {/* Minder producten dan de gevraagde plek: dan sluit de kaart de rij af. */}
          {samenstelPlek !== undefined && samenstelPlek > products.length && samenstelKaart}
          
        </div>

        {/* CSS to hide scrollbar */}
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
    </section>
  );
}