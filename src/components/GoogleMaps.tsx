'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';

declare global {
  interface Window {
    google: any;
  }
}

interface GoogleMapsProps {
  apiKey?: string;
  center?: { lat: number; lng: number };
  zoom?: number;
  className?: string;
}

export default function GoogleMaps({
  apiKey,
  center = { lat: 52.961401972180155, lng: 5.830825077216997 },
  zoom = 15,
  className = ''
}: GoogleMapsProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  const mapsApiKey = apiKey || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';

  useEffect(() => {
    if (!mapRef.current || !isScriptLoaded || !window.google || !window.google.maps) return;

    let isMounted = true;

    // Initialize map - use traditional method for better compatibility
    const initMap = () => {
      if (!isMounted || !mapRef.current || !window.google || !window.google.maps) return;

      try {
        // Clean up existing instances
        if (markerRef.current) {
          markerRef.current.setMap(null);
          markerRef.current = null;
        }

        // Create map instance using traditional method
        const map = new window.google.maps.Map(mapRef.current, {
          center: { lat: center.lat, lng: center.lng },
          zoom,
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          scaleControl: true,
          streetViewControl: false,
          rotateControl: false,
          fullscreenControl: true,
          gestureHandling: 'cooperative',
          clickableIcons: false,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }]
            }
          ]
        });

        mapInstanceRef.current = map;

        // Wait for map to be idle (fully loaded) before adding marker
        window.google.maps.event.addListenerOnce(map, 'idle', () => {
          if (!isMounted || !map) return;

          // Add marker
          markerRef.current = new window.google.maps.Marker({
            position: { lat: center.lat, lng: center.lng },
            map,
            title: 'Wasplek',
            optimized: true
          });

          setIsLoaded(true);

          // Trigger resize to ensure proper rendering
          setTimeout(() => {
            if (window.google && mapInstanceRef.current) {
              window.google.maps.event.trigger(mapInstanceRef.current, 'resize');
            }
          }, 100);
        });
      } catch (error) {
        console.error('Error initializing Google Maps:', error);
        setIsLoaded(false);
      }
    };

    // Small delay to ensure Google Maps is fully initialized
    const timeoutId = setTimeout(() => {
      initMap();
    }, 100);

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      if (markerRef.current) {
        markerRef.current.setMap(null);
        markerRef.current = null;
      }
    };
  }, [isScriptLoaded, center.lat, center.lng, zoom]);

  // Handle window resize
  useEffect(() => {
    if (!isLoaded || !mapInstanceRef.current) return;

    const handleResize = () => {
      if (window.google && mapInstanceRef.current) {
        window.google.maps.event.trigger(mapInstanceRef.current, 'resize');
      }
    };

    const timeoutId = setTimeout(handleResize, 100);
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timeoutId);
    };
  }, [isLoaded]);

  return (
    <>
      <Script
        src={`https://maps.googleapis.com/maps/api/js?key=${mapsApiKey}&loading=async`}
        strategy="lazyOnload"
        onLoad={() => setIsScriptLoaded(true)}
        onError={() => {
          console.error('Failed to load Google Maps script');
          setIsScriptLoaded(false);
        }}
      />
      <div className={`relative w-full h-full min-h-[400px] rounded-2xl overflow-hidden ${className}`}>
        <div ref={mapRef} className="w-full h-full min-h-[400px]" />
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
            <div className="text-gray-900">Kaart laden...</div>
          </div>
        )}
      </div>
    </>
  );
}

