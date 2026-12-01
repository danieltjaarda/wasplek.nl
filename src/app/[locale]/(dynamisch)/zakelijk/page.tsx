import Link from 'next/link';
import InfoPagina, { InfoBlok } from '@/components/InfoPagina';
import { paginaMeta } from '@/lib/seo';
import { SITE } from '@/lib/site';

export const metadata = paginaMeta({
  titel: 'Zakelijk bestellen',
  omschrijving: 'Meerdere wasmachinekasten nodig voor een project of voor verhuur? Vraag bij Wasplek een offerte op maat aan, telefonisch of per e-mail.',
  pad: '/zakelijk',
});

export default function ZakelijkPage() {
  return (
    <InfoPagina
      titel="Zakelijk bestellen"
      pad="/zakelijk"
      intro="Meerdere wasmachinekasten nodig, bijvoorbeeld voor een bouwproject, verhuurwoningen of een gedeelde wasruimte? We maken graag een offerte op maat."
    >
      <InfoBlok titel="Zo werkt het">
        <ol>
          <li>Laat ons weten welke kasten je nodig hebt en hoeveel. Je kunt de modellen bekijken bij de <Link href="/wasmachinekasten">wasmachinekasten</Link> of een opstelling maken in de <Link href="/samenstellen">samensteller</Link>.</li>
          <li>Je krijgt van ons een offerte.</li>
          <li>Na akkoord stemmen we de levering met je af.</li>
        </ol>
      </InfoBlok>

      <InfoBlok titel="Offerte aanvragen">
        <p>
          Bel <a href={`tel:${SITE.telefoonInternationaal}`}>{SITE.telefoon}</a> of mail naar <a href={`mailto:${SITE.email}?subject=Offerte%20zakelijk`}>{SITE.email}</a>.
          Je kunt ook het <Link href="/contact">contactformulier</Link> gebruiken.
        </p>
      </InfoBlok>
    </InfoPagina>
  );
}
