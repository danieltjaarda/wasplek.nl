import { knownProductIds, renderProductPage } from './ProductPageServer';

// Vooraf klaargezet en hooguit een minuut oud; bij een bestelling of een
// wijziging in het adminpaneel wordt de pagina direct ververst.
export const revalidate = 60;

export function generateStaticParams() {
  return knownProductIds();
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return renderProductPage(id, null);
}
