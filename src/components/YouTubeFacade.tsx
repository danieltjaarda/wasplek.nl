'use client';

import { useState } from 'react';

interface YouTubeFacadeProps {
  videoId: string;
  title: string;
  /** Extra parameters voor de speler, zonder `autoplay` (die wordt bij de klik toegevoegd). */
  params?: string;
  className?: string;
}

/**
 * Toont eerst alleen de voorbeeldafbeelding van een YouTube-video met een
 * afspeelknop. De speler zelf (ongeveer 1 MB aan scripts) wordt pas geladen
 * als de bezoeker erop klikt, en begint dan direct te spelen.
 */
export default function YouTubeFacade({ videoId, title, params = 'rel=0&modestbranding=1', className = '' }: YouTubeFacadeProps) {
  const [active, setActive] = useState(false);

  if (active) {
    return (
      <iframe
        className={className}
        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&${params}`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        style={{ border: 'none' }}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setActive(true)}
      aria-label={`${title} afspelen`}
      className={`group cursor-pointer ${className}`}
    >
      <img
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt={title}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-16 h-16 rounded-full bg-white/95 shadow-lg transition-transform duration-300 group-hover:scale-110">
        <svg width="20" height="24" viewBox="0 0 22 26" fill="none" xmlns="http://www.w3.org/2000/svg" className="ml-1" aria-hidden="true">
          <path d="M21 11.2679C22.3333 12.0377 22.3333 13.9623 21 14.7321L3 25.1244C1.66667 25.8942 0 24.9319 0 23.3923L0 2.60769C0 1.06809 1.66667 0.105843 3 0.875643L21 11.2679Z" fill="#292f3e" />
        </svg>
      </span>
    </button>
  );
}
