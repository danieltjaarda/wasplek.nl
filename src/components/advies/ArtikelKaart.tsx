import Image from 'next/image';
import Link from 'next/link';
import type { Artikel } from '@/content/advies/soort';

// Kaart van een adviesartikel: foto, titel en één zin. `compact` laat de zin weg
// (voor "Lees ook" onder een artikel).
export default function ArtikelKaart({ artikel, compact = false }: { artikel: Artikel; compact?: boolean }) {
  return (
    <Link href={`/advies/${artikel.slug}`} className="group block bg-white rounded-2xl p-2.5 sm:p-3 h-full">
      <div className="foto-laadt relative aspect-[16/10] rounded-xl overflow-hidden">
        <Image
          src={artikel.foto.src}
          alt=""
          fill
          sizes={compact ? '(max-width: 640px) 100vw, 240px' : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px'}
          className="object-cover"
        />
      </div>
      <div className="px-1.5 pt-3 pb-1.5">
        <h3 className={`font-bold text-gray-900 leading-snug group-hover:opacity-70 transition-opacity ${compact ? 'text-base' : 'text-lg'}`}>{artikel.titel}</h3>
        {!compact && <p className="text-sm text-gray-900 leading-relaxed mt-1.5">{artikel.kort}</p>}
        <p className="text-xs text-gray-900 mt-2">{artikel.leestijd} min lezen</p>
      </div>
    </Link>
  );
}
