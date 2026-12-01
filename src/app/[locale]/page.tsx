import { getStorefrontProducts } from '@/lib/storefrontData';
import { vanafPrijzen } from '@/lib/kast';
import Home from './HomePageClient';
import { paginaMeta, vragenSchema } from '@/lib/seo';
import JsonLd from '@/components/JsonLd';
import { HOME_VRAGEN } from '@/lib/homeVragen';

// De homepage gaat over het merk en het zelf samenstellen. Het zoekwoord "wasmachine kast"
// hoort bij /wasmachinekasten; zo concurreren de twee pagina's niet met elkaar.
export const metadata = paginaMeta({
  titel: 'Wasplek: stel je eigen wasmachinekast samen',
  titelCompleet: true,
  omschrijving: 'Wasplek maakt van je washok een wasplek. Kies een wasmachinekast uit drie series of stel er zelf een samen die past bij jouw ruimte. Met 10 jaar garantie.',
  pad: '/',
});

// Vooraf klaargezet en hooguit een minuut oud; bij een bestelling of een
// wijziging in het adminpaneel wordt de pagina direct ververst.
export const revalidate = 60;

// De producten voor "Top producten" worden op de server opgehaald en met de
// pagina meegestuurd, zodat ze er meteen staan. De catalogus staat op
// volgorde: de eerste acht zijn de kasten die het meest gekozen worden.
export default async function HomePage() {
  const products = await getStorefrontProducts();
  // De kaarten op de homepage tonen één foto per kast. De volledige fotolijst (tientallen foto's per
  // kast) hoeft dus niet met de pagina mee; dat scheelt flink in wat de bezoeker moet binnenhalen.
  const top = products.slice(0, 8).map(({ images, ...kast }) => ({
    ...kast,
    variants: kast.variants?.map(({ fotos, ...variant }) => variant),
  }));
  return (
    <>
      <JsonLd data={vragenSchema(HOME_VRAGEN.map(({ question, answer }) => ({ vraag: question, antwoord: answer })))} />
      <Home initialProducts={top} vanafPrijzen={vanafPrijzen(products)} />
    </>
  );
}
