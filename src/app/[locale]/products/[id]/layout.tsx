import type { Metadata } from 'next';
import { getStorefrontProducts } from '@/lib/storefrontData';
import { paginaMeta } from '@/lib/seo';
import { korteNaam } from '@/lib/kastPagina';

// Zet test-/dummy-producten op noindex zodat ze niet geïndexeerd kunnen worden.
const NOINDEX_HANDLES = new Set(['dummy-test-bureau']);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  let handle = id;
  try {
    handle = decodeURIComponent(id);
  } catch {
    return {};
  }
  if (NOINDEX_HANDLES.has(handle)) {
    return {
      robots: { index: false, follow: false, nocache: true },
    };
  }

  // Een wasmachinekast krijgt zijn eigen titel en beschrijving, met de maat erbij.
  try {
    const product = (await getStorefrontProducts()).find(p => p.handle === handle || p.id === handle);
    if (product?.kast) {
      const { kast } = product;
      const naam = korteNaam(kast);
      const maat = kast.afmeting.replace(' (BxH)', '');
      // Eigen omschrijving uit de gegevens van de kast, zodat elke kast een andere heeft.
      const omschrijving =
        (kast.tagline ? `${kast.tagline}. ` : '') +
        `Wasmachinekast ${naam} van ${maat} (BxH), draagvermogen ${kast.draagvermogen}. In wit of antraciet, met 10 jaar garantie.`;
      return paginaMeta({
        titel: `Wasmachinekast ${naam} – ${maat}`,
        omschrijving,
        // Ook de link met een gekozen uitvoering (?variant=…) wijst naar dit adres.
        pad: `/products/${product.handle}`,
        afbeelding: product.image ? { url: product.image, alt: `Wasmachinekast ${naam}` } : undefined,
      });
    }
  } catch {
    // Zonder productgegevens blijft de titel van de bovenliggende pagina staan.
  }
  return {};
}

export default function ProductDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
