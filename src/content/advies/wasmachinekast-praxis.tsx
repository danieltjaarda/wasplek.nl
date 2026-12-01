import Link from 'next/link';
import type { Artikel } from './soort';
import { Bron, Kader, Kop, Lijst, P, Tussenkop } from '@/components/advies/Tekst';
import Vanaf from '@/components/advies/Vanaf';

// Zoekwoord: wasmachine kast praxis (590 per maand).
//
// Dit artikel noemt een andere winkel bij naam. Alles wat hier over Praxis
// staat is op 1 december 2026 nagelezen op praxis.nl. Bewust geen namen van
// de merken die via Praxis verkopen en geen prijzen van losse producten: die
// veranderen snel. Pas bij een wijziging ook `bijgewerkt` onderaan aan.

function Inhoud() {
  return (
    <>
      <Kader titel="Wie schrijft dit?">
        <P>
          Wij zijn Wasplek en verkopen zelf wasmachinekasten. We zijn niet verbonden aan Praxis. Wat hier over Praxis staat, komt van praxis.nl en is bekeken op 1 december 2026; het aanbod kan sindsdien veranderd zijn.
        </P>
      </Kader>

      <Kop>Wat verkoopt Praxis?</Kop>
      <P>
        Op praxis.nl staan de spullen voor de wasmachine onder „Opbergers wasruimte”. Daar vind je drie groepen: wasmachinekasten (ruim 350 producten), wasmachine verhogers (ongeveer 100) en tussenstukken om een droger op een wasmachine te zetten.
      </P>
      <P>
        Bijna al die producten worden niet door Praxis zelf verkocht, maar door andere verkopers via de site van Praxis. Bij de wasmachinekasten stond op 1 december 2026 één product met Praxis als verkoper; de rest kwam van partners. De prijzen liepen van € 24,99 voor een rek boven de machine tot ruim € 2.400 voor een grote opstelling.
      </P>

      <Tussenkop>De soorten die je tegenkomt</Tussenkop>
      <Lijst
        punten={[
          <><strong>Een rek of kast boven de machine.</strong> De wasmachine blijft op de vloer staan; je wint alleen opbergruimte erboven.</>,
          <><strong>Een verhoogde kast voor één machine.</strong> De machine staat op hoogte, met een lade of vak eronder.</>,
          <><strong>Een ombouw of set.</strong> Een kast voor de machine met een linnenkast ernaast, of twee kasten naast elkaar.</>,
          <><strong>Een verhoger.</strong> Een laag onderstel, vaak 30 tot 45 cm hoog, met of zonder lade. Praxis heeft er een van het eigen merk Sencys.</>,
        ]}
      />
      <Bron>
        Bron: praxis.nl, de overzichten „Wasmachinekasten”, „Wasmachine verhogers” en „Tussenstukken voor wasmachine &amp; drogers”, bekeken op 1 december 2026.
      </Bron>

      <Kop>Zelf een wasmachine ombouw maken</Kop>
      <P>
        Praxis heeft ook een stappenplan om zelf een meubel voor de wasmachine en droger te maken. Dat is een goede keuze als je handig bent en precies op maat wilt bouwen. Reken het hout zwaar genoeg: een wasmachine is zwaar en beweegt tijdens het centrifugeren, dus het onderstel moet dat aankunnen en de machine mag er niet af kunnen schuiven.
      </P>

      <Kop>Waar let je op als je vergelijkt?</Kop>
      <P>
        Bij zoveel aanbod van verschillende verkopers lopen de kwaliteit en de voorwaarden uiteen. Dit zijn de punten om per kast na te kijken:
      </P>
      <Lijst
        punten={[
          <><strong>Wie verkoopt en levert?</strong> Bij een partner gelden de levertijd, het retourbeleid en de garantie van die verkoper. Kijk dat na voordat je bestelt.</>,
          <><strong>Staat het draagvermogen erbij?</strong> Niet elke productpagina noemt hoeveel de kast draagt. Een wasmachine weegt veel; koop geen kast waarvan je het draagvermogen niet weet.</>,
          <><strong>Staat de machine op de vloer of op hoogte?</strong> Een „wasmachinekast” kan beide zijn. Alleen bij een verhoogde kast hoef je minder te bukken.</>,
          <><strong>Past je machine erin?</strong> Vergelijk de binnenmaat van het vak met de maten van je machine, ook de diepte. Zie <Link href="/advies/afmetingen-wasmachine">afmetingen wasmachine</Link>.</>,
          <><strong>Van welk materiaal is de kast?</strong> In een wasruimte is het vochtig. Kies een afwerking die daartegen kan.</>,
          <><strong>Kan de kast aan de muur vast?</strong> Een hoge kast met een draaiende machine erin moet je vastzetten.</>,
        ]}
      />

      <Kop>Het alternatief: een wasmachinekast van Wasplek</Kop>
      <P>
        Bij Wasplek koop je de kast rechtstreeks bij de winkel die hem levert. Dit weet je bij elke kast vooraf:
      </P>
      <Lijst
        punten={[
          'Het draagvermogen: 120 kg voor een kast voor één machine of een stapelkast, 240 kg voor een dubbele kast.',
          'De machine staat op werkhoogte, met een uittrekbare plank voor de wasmand.',
          'Een melamine afwerking die tegen vocht kan, soft-close deuren en lades, antitrilpootjes en een kiepzekering.',
          '10 jaar garantie en 30 dagen bedenktijd.',
        ]}
      />
      <P>
        De goedkoopste kast kost <Vanaf />. Dat is meer dan een rek boven de machine of een losse verhoger. Wil je alleen de machine wat hoger, dan is een verhoger goedkoper; het verschil lees je bij <Link href="/wasmachine-verhoger">wasmachine verhoger of kast</Link>. Bekijk anders alle <Link href="/wasmachinekasten">wasmachinekasten</Link> of <Link href="/samenstellen">stel zelf een kast samen</Link>.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'wasmachinekast-praxis',
  zoekwoord: 'wasmachine kast praxis',
  titel: 'Wasmachinekast bij Praxis: wat is er te koop?',
  metaTitel: 'Wasmachine kast Praxis: aanbod en waar je op let',
  omschrijving: 'Een wasmachine kast bij Praxis kopen? Dit is het aanbod op praxis.nl, wie het verkoopt en zes punten om na te kijken voordat je een kast bestelt.',
  intro: 'Wie een wasmachine kast bij Praxis zoekt, vindt op praxis.nl een groot aanbod: van een rek boven de machine tot een complete opstelling. Het meeste daarvan wordt niet door Praxis zelf verkocht, maar door andere verkopers via de site. Hier lees je wat er te koop is en waar je op let als je vergelijkt.',
  kort: 'Het aanbod op praxis.nl, wie het verkoopt en zes punten om na te kijken.',
  foto: { src: '/kasten/sfeer-antraciet.jpg', alt: 'Antraciet wasmachinekast met wasmachine en droger naast elkaar', width: 1024, height: 1024 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 4,
  kasten: ['wasmachinekast-enkel-4-0', 'wasmachinekast-stapel-1-0', 'wasmachinekast-dubbel-2-0'],
  kastenKop: 'Wasmachinekasten van Wasplek',
  vragen: [
    {
      vraag: 'Verkoopt Praxis zelf wasmachinekasten?',
      antwoord: 'Op praxis.nl staan ruim 350 wasmachinekasten, maar bijna allemaal van andere verkopers die via Praxis verkopen. Op 1 december 2026 stond er één wasmachinekast met Praxis zelf als verkoper.',
    },
    {
      vraag: 'Heeft Praxis een wasmachine verhoger?',
      antwoord: 'Ja. Praxis verkoopt een wasmachine verhoger met lade van het eigen merk Sencys, en daarnaast verhogers van andere verkopers.',
    },
    {
      vraag: 'Kan ik zelf een wasmachine ombouw maken?',
      antwoord: 'Ja, Praxis heeft daar een stappenplan voor. Zorg dat het onderstel het gewicht van de machine kan dragen en dat de machine er tijdens het centrifugeren niet af kan schuiven.',
    },
  ],
  Inhoud,
};

export default artikel;
