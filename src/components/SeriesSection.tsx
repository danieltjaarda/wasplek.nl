import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SERIES } from '@/lib/kast';

// ============================================================
// "Ontdek onze series" op de homepage, direct onder de hero
// ------------------------------------------------------------
// Drie kaarten (Dubbel, Stapel, Enkel) met de kast los op een gekleurd vlak
// met zachte wolkvormen. De kleuren staan hieronder, zodat het vlak in één
// keer een andere tint kan krijgen.
// ============================================================

const VLAK = '#d3dfdb';
const WOLK = '#e6eeeb';

export default function SeriesSection() {
  return (
    <section className="pt-6 pb-8 md:pt-10 md:pb-12" style={{ backgroundColor: '#f6f7f5' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-6 md:mb-10">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
            <span className="playfair-italic">Ontdek</span> onze series
          </h2>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {SERIES.map(({ slug, titel, uitsnede }) => (
            <Link key={slug} href={`/wasmachinekasten/${slug}`} prefetch={true} className="group block">
              <div
                className="relative overflow-hidden rounded-2xl sm:rounded-3xl aspect-[4/5] sm:aspect-[16/10]"
                style={{ backgroundColor: VLAK }}
              >
                {/* Wolkvormen */}
                <div className="absolute rounded-full aspect-square w-[70%] left-[26%] -top-[22%]" style={{ backgroundColor: WOLK }} />
                <div className="absolute rounded-full aspect-square w-[78%] -left-[22%] top-[52%]" style={{ backgroundColor: WOLK }} />
                <div className="absolute rounded-full aspect-square w-[60%] left-[58%] top-[38%]" style={{ backgroundColor: WOLK }} />
                <div className="absolute inset-x-0 bottom-0 h-[30%]" style={{ backgroundColor: WOLK }} />

                <Image
                  src={uitsnede}
                  alt={`Wasmachinekast uit de ${titel}-serie`}
                  fill
                  sizes="(max-width: 640px) 33vw, (max-width: 1280px) 33vw, 400px"
                  className="object-contain p-2.5 sm:p-4 drop-shadow-xl transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <h3 className="mt-3 text-center text-sm sm:text-xl font-bold text-gray-900">
                {titel}-serie
              </h3>
            </Link>
          ))}
        </div>

        <div className="mt-6 md:mt-8 text-center">
          <Link
            href="/wasmachinekasten"
            prefetch={true}
            className="inline-flex items-center px-6 py-3 bg-gray-900 text-white rounded-full font-medium hover:bg-gray-800 transition-colors"
          >
            Bekijk alle kasten
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
