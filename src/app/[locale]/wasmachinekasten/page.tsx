import KastenOverzicht from './KastenOverzicht';
import { paginaMeta } from '@/lib/seo';
import { OVERZICHT_ZOEK } from '@/lib/kast';

// Vooraf klaargezet en hooguit een minuut oud.
export const revalidate = 60;

export const metadata = paginaMeta({
  titel: OVERZICHT_ZOEK.alle.titel,
  omschrijving: OVERZICHT_ZOEK.alle.omschrijving,
  pad: '/wasmachinekasten',
  afbeelding: { url: '/kasten/kast-dubbel.jpg', width: 1600, height: 1289, alt: 'Witte wasmachinekast met wasmachine en droger naast elkaar' },
});

export default function WasmachinekastenPage() {
  return <KastenOverzicht />;
}
