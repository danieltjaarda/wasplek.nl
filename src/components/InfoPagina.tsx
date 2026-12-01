import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import JsonLd from '@/components/JsonLd';
import { kruimelSchema } from '@/lib/seo';

// ============================================================
// Opmaak van een informatiepagina (over ons, verzending, retourneren, zakelijk)
// ------------------------------------------------------------
// Kruimelpad, titel, een inleiding en daaronder blokken met tekst. Het
// kruimelpad gaat ook als gestructureerde gegevens naar zoekmachines.
// ============================================================

export default function InfoPagina({ titel, pad, intro, children }: { titel: string; pad: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      <JsonLd data={kruimelSchema([{ naam: titel, pad }])} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20">
        <nav className="flex mb-5" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm">
            <li><Link href="/" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Home</Link></li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li><span className="text-gray-900 font-semibold">{titel}</span></li>
          </ol>
        </nav>
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">{titel}</h1>
        {intro && <p className="text-lg text-gray-900 leading-relaxed mt-3">{intro}</p>}
        <div className="mt-8 space-y-4">{children}</div>
      </div>
    </div>
  );
}

/** Eén blok op een informatiepagina. */
export function InfoBlok({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-2xl p-6 md:p-8">
      <h2 className="text-xl font-bold text-gray-900 mb-3">{titel}</h2>
      <div className="space-y-3 text-gray-900 leading-relaxed [&_a]:font-semibold [&_a]:text-gray-900 [&_a]:underline [&_ul]:space-y-1.5 [&_ol]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5">{children}</div>
    </section>
  );
}
