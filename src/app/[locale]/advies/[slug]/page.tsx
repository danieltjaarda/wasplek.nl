import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { ARTIKELEN, artikelVan } from '@/content/advies';
import { Artikeltekst } from '@/components/advies/Tekst';
import ArtikelKaart from '@/components/advies/ArtikelKaart';
import KastKaart from '@/components/KastKaart';
import JsonLd from '@/components/JsonLd';
import { artikelSchema, kruimelSchema, paginaMeta, vragenSchema } from '@/lib/seo';
import { getStorefrontProducts } from '@/lib/storefrontData';
import { isKast } from '@/lib/kast';

// ============================================================
// Eén adviesartikel
// ------------------------------------------------------------
// De tekst komt uit src/content/advies/<slug>.tsx. Deze pagina zet er de
// kop, de foto, de bijbehorende kasten, de vragen en links naar andere
// artikelen omheen, en geeft zoekmachines de gegevens van het artikel.
// Vooraf klaargezet; de kasten (prijzen) zijn hooguit een minuut oud.
// ============================================================

export const revalidate = 60;

export function generateStaticParams() {
  return ARTIKELEN.map(artikel => ({ slug: artikel.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const artikel = artikelVan(slug);
  if (!artikel) return {};
  return paginaMeta({
    titel: artikel.metaTitel,
    omschrijving: artikel.omschrijving,
    pad: `/advies/${artikel.slug}`,
    afbeelding: { url: artikel.foto.src, width: artikel.foto.width, height: artikel.foto.height, alt: artikel.foto.alt },
  });
}

const datumTekst = (datum: string) => new Date(`${datum}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });

export default async function ArtikelPagina({ params }: Params) {
  const { slug } = await params;
  const artikel = artikelVan(slug);
  if (!artikel) notFound();

  const pad = `/advies/${artikel.slug}`;
  const alleKasten = (await getStorefrontProducts()).filter(isKast);
  const kasten = (artikel.kasten ?? []).flatMap(handle => alleKasten.filter(product => product.handle === handle));
  const andere = ARTIKELEN.filter(ander => ander.slug !== artikel.slug).slice(0, 3);
  const { Inhoud } = artikel;

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      <JsonLd
        data={[
          kruimelSchema([{ naam: 'Advies', pad: '/advies' }, { naam: artikel.titel, pad }]),
          artikelSchema({ titel: artikel.titel, omschrijving: artikel.omschrijving, pad, foto: artikel.foto.src, datum: artikel.datum, bijgewerkt: artikel.bijgewerkt }),
          ...(artikel.vragen?.length ? [vragenSchema(artikel.vragen)] : []),
        ]}
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20">
        <nav className="flex mb-5" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm min-w-0">
            <li><Link href="/" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Home</Link></li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li><Link href="/advies" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Advies</Link></li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li className="min-w-0"><span className="block truncate text-gray-900 font-semibold">{artikel.titel}</span></li>
          </ol>
        </nav>

        <article>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">{artikel.titel}</h1>
          <p className="text-sm text-gray-900 mt-3">
            Bijgewerkt op <time dateTime={artikel.bijgewerkt}>{datumTekst(artikel.bijgewerkt)}</time> · {artikel.leestijd} min lezen
          </p>
          <p className="text-lg text-gray-900 leading-relaxed mt-4">{artikel.intro}</p>

          <div className="foto-laadt relative aspect-[16/9] rounded-3xl overflow-hidden mt-6">
            <Image src={artikel.foto.src} alt={artikel.foto.alt} fill priority sizes="(max-width: 768px) 100vw, 720px" className="object-cover" />
          </div>

          <Artikeltekst className="bg-white rounded-3xl p-6 md:p-10 mt-6">
            <Inhoud />
          </Artikeltekst>
        </article>

        {kasten.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">{artikel.kastenKop ?? 'Kasten bij dit artikel'}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-sm:[&>*:nth-child(n+3)]:hidden">
              {kasten.map(product => <KastKaart key={product.id} product={product} />)}
            </div>
            <Link href="/wasmachinekasten" className="inline-flex items-center gap-1.5 font-semibold text-gray-900 mt-5 hover:opacity-70 transition-opacity">
              Bekijk alle wasmachinekasten <ArrowRight className="w-4 h-4" />
            </Link>
          </section>
        )}

        {!!artikel.vragen?.length && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Veelgestelde vragen</h2>
            <div className="space-y-3">
              {artikel.vragen.map(({ vraag, antwoord }) => (
                <div key={vraag} className="bg-white rounded-2xl p-5 md:p-6">
                  <h3 className="font-bold text-gray-900 mb-1.5">{vraag}</h3>
                  <p className="text-gray-900 leading-relaxed">{antwoord}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {andere.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Lees ook</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {andere.map(ander => <ArtikelKaart key={ander.slug} artikel={ander} compact />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
