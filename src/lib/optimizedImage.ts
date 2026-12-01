/**
 * Verkleinde, moderne (AVIF/WebP) versie van een afbeelding via de ingebouwde
 * afbeeldingsoptimalisatie van Next/Vercel.
 *
 * Bedoeld voor gewone <img>-tags, waar overstappen op next/image de opmaak zou
 * veranderen. Een productfoto van 150 kB wordt zo ongeveer 10 kB.
 *
 * De breedtes moeten voorkomen in `images.deviceSizes` of `images.imageSizes`
 * in next.config.js; andere breedtes weigert de optimalisatie.
 */
export type ImageWidth = 64 | 80 | 96 | 128 | 256 | 360 | 384 | 640 | 828 | 1080 | 1200 | 1920;

// Zelfde hosts als `images.remotePatterns` in next.config.js.
const REMOTE_HOSTS = ['cdn.shopify.com', 'images.unsplash.com'];

function canOptimize(src: unknown): src is string {
  if (typeof src !== 'string' || !src) return false;
  // SVG en GIF blijven zoals ze zijn (vector resp. animatie), net als al verwerkte URL's.
  if (/\.(svg|gif)(\?|#|$)/i.test(src) || src.startsWith('/_next/') || src.startsWith('data:')) return false;
  if (src.startsWith('/')) return !src.startsWith('//');
  try {
    const { protocol, hostname } = new URL(src);
    return protocol === 'https:' && REMOTE_HOSTS.some(h => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** URL van de afbeelding op de gevraagde breedte; onbekende bronnen blijven ongewijzigd. */
export function optimizedSrc(src: string, width: ImageWidth): string {
  if (!canOptimize(src)) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}

/** `srcSet` met meerdere breedtes, zodat de browser zelf de passende kiest. */
export function optimizedSrcSet(src: string, widths: ImageWidth[]): string | undefined {
  if (!canOptimize(src)) return undefined;
  return widths.map(w => `${optimizedSrc(src, w)} ${w}w`).join(', ');
}
