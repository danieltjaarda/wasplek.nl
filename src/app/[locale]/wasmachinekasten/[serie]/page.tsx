import type { Metadata } from 'next';
import { paginaMeta } from '@/lib/seo';
import { notFound } from 'next/navigation';
import { OVERZICHT_ZOEK, SERIES, isSerieSlug } from '@/lib/kast';
import KastenOverzicht from '../KastenOverzicht';

// Vooraf klaargezet en hooguit een minuut oud.
export const revalidate = 60;

export function generateStaticParams() {
  return SERIES.map(serie => ({ serie: serie.slug }));
}

type Params = { params: Promise<{ serie: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { serie } = await params;
  const gekozen = SERIES.find(item => item.slug === serie);
  if (!gekozen) return {};
  return paginaMeta({
    titel: OVERZICHT_ZOEK[gekozen.slug].titel,
    omschrijving: OVERZICHT_ZOEK[gekozen.slug].omschrijving,
    pad: `/wasmachinekasten/${gekozen.slug}`,
    afbeelding: { url: gekozen.foto, width: 1600, height: 1289, alt: `Wasmachinekast uit de ${gekozen.titel}-serie` },
  });
}

export default async function SeriePage({ params }: Params) {
  const { serie } = await params;
  if (!isSerieSlug(serie)) notFound();
  return <KastenOverzicht serie={serie} />;
}
