import { getStorefrontProducts } from '@/lib/storefrontData';
import { isKast, prijs } from '@/lib/kast';
import { ALLE_MODULES } from '@/lib/samensteller';
import type { KastInfo } from '@/types';

// De laagste prijs voor in de tekst van een artikel: van al onze kasten, van één
// serie, of van een los onderdeel uit de samensteller (`onderdeel` is de code,
// bijvoorbeeld "WDLT" voor de losse stapelkast). Zo blijft een zin als
// "vanaf €276,28" kloppen als de prijzen veranderen.
export default async function Vanaf({ serie, onderdeel }: { serie?: KastInfo['serie']; onderdeel?: string }) {
  if (onderdeel) {
    const gevonden = ALLE_MODULES.find(module => module.code === onderdeel);
    if (!gevonden) return null;
    return <>{prijs(Math.min(...Object.values(gevonden.uitvoeringen).map(uitvoering => uitvoering.prijs)))}</>;
  }
  const kasten = (await getStorefrontProducts()).filter(isKast).filter(product => !serie || product.kast.serie === serie);
  if (kasten.length === 0) return null;
  return <>{prijs(Math.min(...kasten.map(product => product.price)))}</>;
}
