/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import type { KastInfo, Product } from '@/types';
import { KAST_KLEUREN, prijs, uitsnedeVoor } from '@/lib/kast';
import { optimizedSrc, optimizedSrcSet } from '@/lib/optimizedImage';

// ============================================================
// Productkaart op de overzichtspagina van de kasten
// ------------------------------------------------------------
// Bewust eenvoudig: foto, naam, maat en prijs. Bij aanwijzen valt de kamer
// weg en blijft alleen de kast staan (als er een uitsnede van de foto is).
// ============================================================

export default function KastKaart({ product }: { product: Product & { kast: KastInfo } }) {
  const { kast } = product;
  const uitsnede = uitsnedeVoor(product.image);
  const was = product.compareAtPrice && product.compareAtPrice > product.price ? product.compareAtPrice : null;
  // Korte naam, zoals op de homepage: "Dubbel 2.0" in plaats van "Wasdroom Dubbel 2.0".
  const naam = `${kast.serie} ${kast.model}${kast.plus ? ' +' : ''}`;
  const kleuren = (product.options || []).find(optie => optie.name.toLowerCase().includes('kleur'))?.values ?? [];

  return (
    <Link href={`/products/${product.handle}`} prefetch={true} className="group block bg-white rounded-2xl p-2.5 sm:p-3">
      <div className="foto-laadt relative rounded-xl overflow-hidden aspect-[4/3]">
        <img
          src={optimizedSrc(product.image, 640)}
          srcSet={optimizedSrcSet(product.image, [384, 640, 828])}
          sizes="(min-width: 1024px) 33vw, 50vw"
          alt={product.name}
          loading="lazy"
          decoding="async"
          className={`w-full h-full object-cover ${
            uitsnede ? 'transition-opacity duration-500! ease-in-out group-hover:opacity-0 group-hover:delay-100' : 'transition-transform duration-500! group-hover:scale-105'
          }`}
        />
        {uitsnede && (
          <img
            src={optimizedSrc(uitsnede, 640)}
            srcSet={optimizedSrcSet(uitsnede, [384, 640, 828])}
            sizes="(min-width: 1024px) 33vw, 50vw"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-0 transition-opacity duration-150! delay-500 group-hover:opacity-100 group-hover:delay-0"
          />
        )}
      </div>

      <div className="px-1 pt-3 pb-1">
        <h3 className="text-sm sm:text-base font-bold text-gray-900 leading-tight">{naam}</h3>
        <p className="text-xs sm:text-sm text-gray-900 mt-0.5">{kast.afmeting}</p>
        <div className="flex items-center justify-between gap-2 mt-2">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base sm:text-lg font-bold text-gray-900">{prijs(product.price)}</span>
            {was && <span className="text-xs text-gray-900 line-through">{prijs(was)}</span>}
          </div>
          {kleuren.length > 0 && (
            <div className="hidden sm:flex gap-1 flex-shrink-0" aria-label={`Kleuren: ${kleuren.join(', ')}`}>
              {kleuren.map(kleur => (
                <span key={kleur} title={kleur} className="w-4 h-4 rounded-full border border-gray-300" style={{ backgroundColor: KAST_KLEUREN[kleur] ?? '#E5E7EB' }} />
              ))}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
