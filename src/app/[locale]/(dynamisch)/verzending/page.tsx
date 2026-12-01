import Link from 'next/link';
import InfoPagina, { InfoBlok } from '@/components/InfoPagina';
import { paginaMeta } from '@/lib/seo';
import { KAST_VAST } from '@/lib/kast';
import { FREE_SHIPPING_THRESHOLD } from '@/lib/shipping';

export const metadata = paginaMeta({
  titel: 'Verzending en levering',
  omschrijving: `Levertijd ${KAST_VAST.levertijd}, bezorging in Nederland en België. Je kiest zelf de bezorgdag en de kast komt gedemonteerd, met handleiding.`,
  pad: '/verzending',
});

export default function VerzendingPage() {
  return (
    <InfoPagina titel="Verzending en levering" pad="/verzending" intro="Zo komt je wasmachinekast bij je thuis.">
      <InfoBlok titel="Levertijd">
        <p>De levertijd van een wasmachinekast is {KAST_VAST.levertijd}.</p>
      </InfoBlok>

      <InfoBlok titel="Bezorggebied en kosten">
        <p>We bezorgen in Nederland en België.</p>
        <p>Bestellingen vanaf €{FREE_SHIPPING_THRESHOLD} bezorgen we gratis. Dat geldt dus voor elke wasmachinekast.</p>
      </InfoBlok>

      <InfoBlok titel="Bezorgdag">
        <p>Bij het afrekenen kies je zelf de bezorgdag. De vervoerder neemt contact met je op over de levering; daarom vragen we bij je bestelling om een telefoonnummer.</p>
      </InfoBlok>

      <InfoBlok titel="Zo wordt de kast geleverd">
        <p>De kast komt gedemonteerd, in dozen, met een handleiding erbij. De onderdelen passen met een plug-and-play systeem in elkaar.</p>
      </InfoBlok>

      <InfoBlok titel="Vragen over je levering">
        <p>Neem <Link href="/contact">contact</Link> met ons op, dan zoeken we het voor je uit. Terugsturen? Lees hoe dat gaat bij <Link href="/retourneren">retourneren</Link>.</p>
      </InfoBlok>
    </InfoPagina>
  );
}
