import { revalidatePath, revalidateTag } from 'next/cache';

// ============================================================
// Verversen van de vooraf klaargezette winkelpagina's
// ------------------------------------------------------------
// De homepage, productpagina's en categoriepagina's worden vooraf klaargezet
// en komen direct van het netwerk, zonder dat de server ze per bezoek tekent.
// Ze zijn hooguit een minuut oud. Verandert er iets dat de bezoeker moet zien
// (een bestelling die van de voorraad af gaat, een product dat in het
// adminpaneel wordt aangepast), dan worden ze hier direct ververst.
// ============================================================

export const STOREFRONT_TAG = 'storefront';

export function revalidateStorefront(reason: string): void {
  try {
    // De bewaarde productgegevens direct laten vervallen, en daarna alle pagina's.
    revalidateTag(STOREFRONT_TAG, { expire: 0 });
    revalidatePath('/', 'layout');
    console.log(`♻️ Winkelpagina's ververst: ${reason}`);
  } catch (error) {
    // Buiten een verzoek (bijvoorbeeld in een losse test) valt er niets te verversen.
    console.warn('⚠️ Winkelpagina\'s verversen niet gelukt:', error instanceof Error ? error.message : error);
  }
}
