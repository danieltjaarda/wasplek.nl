'use client';

import { useState, useEffect } from 'react';

interface StickyProductImageProps {
  productImage: string;
  productTitle: string;
  originalImageRef: React.RefObject<HTMLDivElement | null>;
  hideAfterRef?: React.RefObject<HTMLDivElement | null>;
}

export default function StickyProductImage({
  productImage,
  productTitle,
  originalImageRef,
  hideAfterRef
}: StickyProductImageProps) {
  const [showSticky, setShowSticky] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (!originalImageRef.current) return;

      const rect = originalImageRef.current.getBoundingClientRect();
      // Show sticky when original image is scrolled out of view (top is above viewport)
      let shouldShowSticky = rect.bottom < 0;
      
      // Hide sticky when hideAfterRef section is scrolled out of view
      if (shouldShowSticky && hideAfterRef?.current) {
        const hideAfterRect = hideAfterRef.current.getBoundingClientRect();
        // Hide when the section is completely out of view (top is above viewport)
        if (hideAfterRect.bottom < 0) {
          shouldShowSticky = false;
        }
      }
      
      setShowSticky(shouldShowSticky);
    };

    // Initial check
    handleScroll();

    // Add scroll listener
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [originalImageRef, hideAfterRef]);

  return (
    <div className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ease-in-out md:hidden ${
      showSticky 
        ? 'translate-y-0 opacity-100' 
        : '-translate-y-full opacity-0 pointer-events-none'
    }`}>
      {/* Just the product image - no containers, no background */}
      <div className="px-6 py-4">
        <img
          src={productImage}
          alt={productTitle}
          className="w-full h-auto max-h-[200px] object-contain"
          style={{ display: 'block', borderRadius: '2rem' }}
        />
      </div>
    </div>
  );
}

