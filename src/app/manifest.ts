import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

// Gegevens voor wie de site aan het beginscherm van een telefoon toevoegt.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.naam}: wasmachinekasten`,
    short_name: SITE.naam,
    description: SITE.omschrijving,
    start_url: '/',
    display: 'standalone',
    lang: 'nl',
    background_color: '#f6f7f5',
    theme_color: '#292f3e',
    icons: [
      { src: '/wasplek-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/wasplek-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
