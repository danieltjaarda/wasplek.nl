'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

// Sfeerbeelden van de kasten in verschillende ruimtes. Het zijn impressies
// (gegenereerde beelden), geen foto's van klanten.
const sfeer = [
  { label: 'Bijkeuken', image: '/kasten/sfeer-bijkeuken.jpg', alt: 'Witte wasmachinekast in een bijkeuken' },
  { label: 'Badkamer', image: '/kasten/sfeer-badkamer.jpg', alt: 'Witte wasmachinekast naast het badkamermeubel' },
  { label: 'Antraciet', image: '/kasten/sfeer-antraciet.jpg', alt: 'Antraciet wasmachinekast in een wasruimte' },
  { label: 'In een nis', image: '/kasten/sfeer-hoog.jpg', alt: 'Stapelkast voor wasmachine en droger in een nis' },
  { label: 'Zolder', image: '/kasten/sfeer-zolder.jpg', alt: 'Witte wasmachinekast onder een dakraam' },
];

function Tegel({ index, hoog = false }: { index: number; hoog?: boolean }) {
  const beeld = sfeer[index];
  return (
    <div className={`foto-laadt relative rounded-xl sm:rounded-2xl overflow-hidden group ${hoog ? 'row-span-2' : ''}`}>
      <Image
        src={beeld.image}
        alt={beeld.alt}
        fill
        sizes="(max-width: 640px) 50vw, 25vw"
        className="object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
      <p className="absolute bottom-3 left-3 text-white text-xs sm:text-sm font-medium">
        {beeld.label}
      </p>
    </div>
  );
}

export default function InfluencerSection() {
  const counterRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          // Telt op naar het aantal jaren garantie.
          const target = 10;
          const duration = 900;
          const steps = 10;
          const increment = target / steps;
          let current = 0;
          const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
              setCount(target);
              clearInterval(timer);
            } else {
              setCount(Math.floor(current));
            }
          }, duration / steps);
        }
      },
      { threshold: 0.5 }
    );
    if (counterRef.current) observer.observe(counterRef.current);
    return () => observer.disconnect();
  }, [hasAnimated]);

  return (
    <section className="py-12 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Title */}
        <div className="mb-6 sm:mb-10">
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-gray-900 tracking-tight">
            #WASPLEK
          </h2>
          <p className="text-sm sm:text-base text-gray-900 mt-1">
            Zo kan jouw wasruimte eruitzien. De beelden zijn een impressie.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 auto-rows-[180px] sm:auto-rows-[260px]">
          <Tegel index={0} />
          <Tegel index={1} />
          <Tegel index={2} />
          <Tegel index={3} hoog />
          <Tegel index={4} />

          {/* Widget - spans 2 columns */}
          <div ref={counterRef} className="col-span-2 rounded-xl sm:rounded-2xl bg-gray-50 flex flex-col items-center justify-center text-center px-6">
            <span className="text-3xl sm:text-5xl font-black text-gray-900 tabular-nums">{count} jaar</span>
            <span className="text-sm sm:text-base text-gray-900 mt-1">garantie op elke kast</span>
          </div>
        </div>
      </div>
    </section>
  );
}
