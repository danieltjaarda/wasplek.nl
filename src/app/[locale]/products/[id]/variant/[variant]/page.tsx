import { renderProductPage } from '../../ProductPageServer';

// Een link met ?variant=... komt hier uit (zie next.config.js). Elke variant
// krijgt zo zijn eigen klaargezette pagina, die bij het eerste bezoek wordt gemaakt.
export const revalidate = 60;

export function generateStaticParams() {
  return [];
}

export default async function ProductVariantPage({ params }: { params: Promise<{ id: string; variant: string }> }) {
  const { id, variant } = await params;
  return renderProductPage(id, variant);
}
