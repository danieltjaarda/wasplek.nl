import Link from 'next/link';
import InfoPagina, { InfoBlok } from '@/components/InfoPagina';
import { paginaMeta } from '@/lib/seo';
import { SITE } from '@/lib/site';

export const metadata = paginaMeta({
  titel: 'Retourneren',
  omschrijving: 'Je hebt 30 dagen bedenktijd op je wasmachinekast. Lees hoe je een retour aanmeldt en wanneer je je geld terugkrijgt.',
  pad: '/retourneren',
});

export default function RetournerenPage() {
  return (
    <InfoPagina titel="Retourneren" pad="/retourneren" intro="Past de kast toch niet of bevalt hij niet? Je hebt 30 dagen bedenktijd.">
      <InfoBlok titel="30 dagen bedenktijd">
        <p>Je kunt je bestelling binnen 30 dagen na ontvangst retourneren, zonder opgave van reden.</p>
      </InfoBlok>

      <InfoBlok titel="Zo meld je een retour aan">
        <ol>
          <li>Mail naar <a href={`mailto:${SITE.email}?subject=Retour`}>{SITE.email}</a> of bel <a href={`tel:${SITE.telefoonInternationaal}`}>{SITE.telefoon}</a>, en vermeld je bestelnummer.</li>
          <li>We regelen het retour met je.</li>
          <li>Stuur het product compleet terug, zo mogelijk in de originele verpakking.</li>
        </ol>
      </InfoBlok>

      <InfoBlok titel="Kosten en terugbetaling">
        <p>De kosten voor het retourneren zijn voor onze rekening.</p>
        <p>Je krijgt het betaalde bedrag terug via dezelfde betaalmethode, uiterlijk 14 dagen nadat we je melding hebben ontvangen.</p>
      </InfoBlok>

      <InfoBlok titel="Volledige voorwaarden">
        <p>De volledige regels, de uitzonderingen en het modelformulier staan op de pagina over het <Link href="/herroepingsrecht">herroepingsrecht</Link>.</p>
      </InfoBlok>
    </InfoPagina>
  );
}
