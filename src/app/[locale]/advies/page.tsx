import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ARTIKELEN } from '@/content/advies';
import ArtikelKaart from '@/components/advies/ArtikelKaart';
import JsonLd from '@/components/JsonLd';
import { kruimelSchema, lijstSchema, paginaMeta } from '@/lib/seo';

// ============================================================
// Overzicht van de adviesartikelen
// ------------------------------------------------------------
// De artikelen staan in src/content/advies. Elk artikel beantwoordt één
// vraag rond de wasruimte en leidt naar de kasten die daarbij passen.
// ============================================================

export const metadata = paginaMeta({
  titel: 'Advies voor je wasruimte',
  omschrijving: 'Praktisch advies over je wasruimte: de maten van een wasmachine, aansluiten, stapelen, de bijkeuken inrichten en welke wasmachinekast erbij past.',
  pad: '/advies',
});

export default function AdviesPagina() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      <JsonLd
        data={[
          kruimelSchema([{ naam: 'Advies', pad: '/advies' }]),
          lijstSchema('Advies voor je wasruimte', ARTIKELEN.map(artikel => ({ naam: artikel.titel, pad: `/advies/${artikel.slug}` }))),
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20">
        <nav className="flex mb-5" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm">
            <li><Link href="/" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Home</Link></li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li><span className="text-gray-900 font-semibold">Advies</span></li>
          </ol>
        </nav>

        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
          Advies voor je <span className="playfair-italic">wasruimte</span>
        </h1>
        <p className="text-gray-900 mt-2 max-w-2xl">
          Wat zijn de maten van een wasmachine, hoe sluit je hem aan en wat is de beste plek voor de droger? Hier vind je praktische antwoorden, zodat je weet wat past voordat je een kast kiest.
        </p>

        <h2 className="sr-only">Alle artikelen</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5 mt-8">
          {ARTIKELEN.map(artikel => <ArtikelKaart key={artikel.slug} artikel={artikel} />)}
        </div>

        <section className="mt-14 bg-white rounded-3xl p-6 md:p-10">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">Weet je al wat je zoekt?</h2>
          <p className="text-gray-900 leading-relaxed mt-3 max-w-3xl [&_a]:font-semibold [&_a]:text-gray-900 [&_a]:underline">
            Bekijk dan alle <Link href="/wasmachinekasten">wasmachinekasten</Link>, de <Link href="/wasmachine-droger-kast">kasten voor wasmachine en droger</Link>, of <Link href="/samenstellen">stel zelf een kast samen</Link> die precies in jouw ruimte past.
          </p>
        </section>
      </div>
    </div>
  );
}
