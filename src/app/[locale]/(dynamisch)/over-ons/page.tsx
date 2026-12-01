import Link from 'next/link';
import InfoPagina, { InfoBlok } from '@/components/InfoPagina';
import { paginaMeta } from '@/lib/seo';
import { SITE } from '@/lib/site';
import { KAST_VAST } from '@/lib/kast';

export const metadata = paginaMeta({
  titel: 'Over ons',
  omschrijving: 'Wasplek is een webwinkel in wasmachinekasten: wasmachine en droger op werkhoogte, kant-en-klaar of zelf samengesteld. Lees wie we zijn en waar je op kunt rekenen.',
  pad: '/over-ons',
});

export default function OverOnsPage() {
  return (
    <InfoPagina
      titel="Over Wasplek"
      pad="/over-ons"
      intro="Wasplek is een webwinkel in wasmachinekasten. We maken van een rommelig washok een plek waar wasmachine en droger op hoogte staan en alles zijn eigen plaats heeft."
    >
      <InfoBlok titel="Wat we verkopen">
        <p>
          Kasten voor wasmachine en droger, in drie series: <Link href="/wasmachinekasten/dubbel">Dubbel</Link> (naast elkaar),{' '}
          <Link href="/wasmachinekasten/stapel">Stapel</Link> (boven elkaar) en <Link href="/wasmachinekasten/enkel">Enkel</Link> (één machine).
          Elke kast is er in wit en antraciet, met zwarte of zilveren handgrepen.
        </p>
        <p>
          Past een kant-en-klare opstelling niet in jouw ruimte? Dan <Link href="/samenstellen">stel je zelf een combinatie samen</Link> uit losse kasten.
        </p>
      </InfoBlok>

      <InfoBlok titel="Waar je op kunt rekenen">
        <ul>
          <li>• 10 jaar garantie op elke wasmachinekast</li>
          <li>• 30 dagen bedenktijd na ontvangst</li>
          <li>• Levertijd {KAST_VAST.levertijd}</li>
          <li>• Bezorging in Nederland en België</li>
        </ul>
      </InfoBlok>

      <InfoBlok titel="Wie we zijn">
        <p>
          {SITE.naam} is een handelsnaam van {SITE.bedrijf}, gevestigd aan de {SITE.adres.straat} in {SITE.adres.plaats} (KvK {SITE.kvk}).
        </p>
        <p>
          Vragen? Bel <a href={`tel:${SITE.telefoonInternationaal}`}>{SITE.telefoon}</a>, mail naar <a href={`mailto:${SITE.email}`}>{SITE.email}</a> of
          gebruik het <Link href="/contact">contactformulier</Link>.
        </p>
      </InfoBlok>
    </InfoPagina>
  );
}
