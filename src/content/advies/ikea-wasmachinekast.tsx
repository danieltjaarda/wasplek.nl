import Link from 'next/link';
import type { Artikel } from './soort';
import { Bron, Kader, Kop, Lijst, P, Tabel, Tussenkop } from '@/components/advies/Tekst';
import Vanaf from '@/components/advies/Vanaf';

// Zoekwoord: ikea wasmachine kast (4.400 per maand), met de varianten
// wasmachine kast ikea (2.400), dubbele wasmachine kast ikea (2.400) en
// wasmachine ombouw ikea (1.600).
//
// Dit artikel noemt een andere winkel bij naam. Alles wat hier over IKEA
// staat is op 1 december 2026 nagelezen op de site van IKEA zelf (de
// adressen staan in de bronregel in de tekst). Pas bij een wijziging ook
// `bijgewerkt` onderaan aan, en schrijf niets over IKEA wat niet op hun
// eigen site staat.

function Inhoud() {
  return (
    <>
      <Kader titel="Wie schrijft dit?">
        <P>
          Wij zijn Wasplek en verkopen zelf wasmachinekasten. We zijn niet verbonden aan IKEA. Wat hier over IKEA staat, komt van ikea.com en is bekeken op 1 december 2026; prijzen en assortiment kunnen sindsdien veranderd zijn.
        </P>
      </Kader>

      <Kop>Wat verkoopt IKEA voor de wasmachine?</Kop>
      <P>
        IKEA heeft een afdeling „Wasmachinekasten &amp; wasmachinerekken”. Daarin staat opbergruimte voor boven en naast een wasmachine die op de vloer staat. Daarnaast verkoopt IKEA een onderstel dat de machine hoger zet, en een stapelset.
      </P>

      <Tussenkop>NYSJÖN: een kast boven de wasmachine</Tussenkop>
      <P>
        De NYSJÖN kast voor wasmachine is 65 cm breed, 30 cm diep en 190 cm hoog en kost € 79. De wasmachine blijft op de vloer staan; de kast staat eromheen en geeft planken boven de machine. IKEA omschrijft het zelf zo: „Tover de ruimte boven je wasmachine om tot slimme opbergruimte.” Er is ook een combinatie met een smalle kast voor wasgoed ernaast.
      </P>

      <Tussenkop>ENHET onderstel: een verhoger van 45 cm</Tussenkop>
      <P>
        Het ENHET droger/wasmachineonderstel is 60 cm breed, 61,6 cm diep en 45 cm hoog en kost € 99. Het heeft een lade en een uittrekbare plank, en is volgens IKEA getest voor 100 kg. Eén onderstel is voor één apparaat; IKEA schrijft erbij dat je apparaten er niet op elkaar mag stapelen.
      </P>

      <Tussenkop>ENHET wasruimte: combinaties met wandkasten</Tussenkop>
      <P>
        In de ENHET-serie voor de wasruimte zitten combinaties van wandkasten, een werkblad op poten en open rekken. De machines staan daarbij op de vloer, onder de wandkasten of onder het werkblad. Eén combinatie bevat het onderstel van 45 cm.
      </P>

      <Tussenkop>TYKARP: een stapelset</Tussenkop>
      <P>
        De TYKARP stapelset kost € 39. IKEA noemt hem voor zijn eigen machines: „Noodzakelijk wanneer je de UDDARP wasmachine en droogtrommel wilt stapelen.”
      </P>
      <Bron>
        Bron: ikea.com/nl, productpagina's van NYSJÖN kast voor wasmachine, ENHET droger/wasmachineonderstel, ENHET opbergcombinaties en TYKARP stapelset, bekeken op 1 december 2026.
      </Bron>

      <Kop>Wat IKEA niet heeft</Kop>
      <P>
        Een hoge kast waarin de wasmachine zelf op werkhoogte staat, zoals een wasmachinekast, stond op 1 december 2026 niet in het assortiment van IKEA Nederland. Het hoogste waar je de machine op zet is het onderstel van 45 cm.
      </P>

      <Kop>Dubbele wasmachinekast van IKEA</Kop>
      <P>
        Een dubbele wasmachinekast van IKEA, waarin wasmachine en droger naast elkaar in één kast staan, is er niet. IKEA raadt voor twee machines twee onderstellen aan: „Gebruik er 1 of plaats er 2 naast elkaar”. Dat kost samen € 198 en zet beide machines 45 cm hoger.
      </P>
      <P>
        Wil je beide machines op werkhoogte in één meubel, met kasten eromheen, dan kom je uit bij een <Link href="/wasmachinekasten/dubbel">dubbele wasmachinekast</Link>. Die draagt 240 kg en is er vanaf <Vanaf serie="Dubbel" />.
      </P>

      <Kop>Een wasmachine ombouw maken van IKEA-kasten</Kop>
      <P>
        Op internet staan veel voorbeelden van een wasmachine ombouw van IKEA-kasten, vaak gemaakt van PAX, METOD of PLATSA. Daarbij zijn er twee soorten, en het verschil is belangrijk.
      </P>
      <Lijst
        punten={[
          <><strong>Kasten om de machine heen.</strong> De wasmachine staat op de vloer en de kasten staan ernaast en erboven. IKEA Nederland beschrijft het voor zijn eigen machines zo: „Het apparaat komt dus niet in een kast maar tussen of naast andere kasten te staan.”</>,
          <><strong>De machine op een kast.</strong> De wasmachine staat op een kast of plank om hem op hoogte te krijgen. Daar zijn de kasten van IKEA niet voor gemaakt. IKEA Zweden schrijft dat het afraadt een wasmachine op een IKEA-kast te zetten, en IKEA Australië dat METOD-kasten niet ontworpen zijn om een wasmachine of droger te dragen.</>,
        ]}
      />
      <P>
        Een wasmachine is zwaar en beweegt tijdens het centrifugeren. Wil je hem op hoogte hebben, gebruik dan iets wat daarvoor gemaakt en getest is: een onderstel, of een wasmachinekast met een opgegeven draagvermogen.
      </P>
      <Bron>
        Bron: klantenservice-artikelen op ikea.com/nl („Monteer ik een IKEA vaatwasser of wasmachine in een kast of onder het werkblad?”), ikea.com/se/en en ikea.com/au/en, bekeken op 1 december 2026.
      </Bron>

      <Kop>IKEA of een wasmachinekast: de verschillen</Kop>
      <Tabel
        koppen={['', 'IKEA', 'Wasmachinekast van Wasplek']}
        rijen={[
          ['Waar staat de machine', 'Op de vloer, of 45 cm hoger op het onderstel', 'Op werkhoogte in de kast'],
          ['Twee machines', 'Twee onderstellen naast elkaar', 'Eén kast: naast elkaar of op elkaar'],
          ['Draagvermogen', 'Onderstel getest voor 100 kg', '120 kg voor één machine of een stapelkast, 240 kg voor een dubbele kast'],
          ['Opbergruimte', 'Boven en naast de machine', 'Onder, boven en naast de machine, in één kast'],
          ['Kleur', 'Vooral wit', 'Wit of antraciet'],
          ['Prijs', 'Kast boven de machine € 79, onderstel € 99', <>Vanaf <Vanaf /></>],
        ]}
      />

      <Kop>Wanneer is IKEA genoeg, en wanneer niet?</Kop>
      <Tussenkop>IKEA is genoeg als</Tussenkop>
      <Lijst
        punten={[
          'je vooral opbergruimte boven de machine zoekt en de machine op de vloer mag blijven staan;',
          'je een klein budget hebt;',
          'je de machine een stuk hoger wilt en 45 cm voor jou genoeg is.',
        ]}
      />
      <Tussenkop>Een wasmachinekast past beter als</Tussenkop>
      <Lijst
        punten={[
          'je de machine op werkhoogte wilt, zodat je niet hoeft te bukken bij het in- en uitladen;',
          'je wasmachine en droger in één kast wilt, naast elkaar of op elkaar;',
          'je één geheel wilt met deuren, lades en een uittrekbare plank voor de wasmand;',
          'je de breedte precies wilt laten aansluiten op je ruimte.',
        ]}
      />
      <P>
        Een wasmachinekast is duurder dan de oplossingen van IKEA. Daar staat tegenover dat de kast gemaakt is om een draaiende wasmachine te dragen, met antitrilpootjes en een kiepzekering, en dat er 10 jaar garantie op zit. Bekijk alle <Link href="/wasmachinekasten">wasmachinekasten</Link>, of <Link href="/samenstellen">stel zelf een kast samen</Link> die in jouw ruimte past.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'ikea-wasmachinekast',
  zoekwoord: 'ikea wasmachine kast',
  titel: 'IKEA wasmachinekast: wat is er te koop en wat niet?',
  metaTitel: 'IKEA wasmachine kast: wat is er te koop en wat niet?',
  omschrijving: 'Welke wasmachinekast verkoopt IKEA? NYSJÖN, ENHET en het onderstel van 45 cm op een rij, met prijzen, en wanneer een wasmachinekast op werkhoogte beter past.',
  intro: 'Zoek je een IKEA wasmachinekast, dan vind je bij IKEA vooral opbergruimte boven en naast de wasmachine, en een onderstel dat de machine 45 cm hoger zet. Een hoge kast waarin de machine op werkhoogte staat, heeft IKEA niet. Hier lees je wat IKEA wel verkoopt, wat het kost en wanneer een wasmachinekast beter bij je past.',
  kort: 'Wat IKEA verkoopt voor de wasmachine, wat het kost en wat het verschil is met een wasmachinekast.',
  foto: { src: '/kasten/sfeer-bijkeuken.jpg', alt: 'Witte wasmachinekast met wasmachine en droger op werkhoogte', width: 1024, height: 1024 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 5,
  kasten: ['wasmachinekast-enkel-4-0', 'wasmachinekast-dubbel-1-0', 'wasmachinekast-dubbel-2-0'],
  kastenKop: 'Wasmachinekasten van Wasplek',
  vragen: [
    {
      vraag: 'Verkoopt IKEA een wasmachinekast?',
      antwoord: 'IKEA verkoopt de NYSJÖN kast voor wasmachine: een kast van 65 x 30 x 190 cm die om en boven een wasmachine staat die op de vloer blijft. Een kast waarin de machine zelf op werkhoogte staat, stond op 1 december 2026 niet in het assortiment van IKEA Nederland.',
    },
    {
      vraag: 'Heeft IKEA een dubbele wasmachinekast?',
      antwoord: 'Nee. Voor wasmachine en droger naast elkaar raadt IKEA twee ENHET-onderstellen aan. Die zetten de machines 45 cm hoger.',
    },
    {
      vraag: 'Kan ik een wasmachine op een IKEA-kast zetten?',
      antwoord: 'Daar zijn de kasten niet voor gemaakt. IKEA Nederland schrijft dat een wasmachine niet in een kast komt maar tussen of naast kasten staat. IKEA Zweden raadt af een wasmachine op een IKEA-kast te zetten.',
    },
    {
      vraag: 'Hoe hoog is de verhoger van IKEA?',
      antwoord: 'Het ENHET droger/wasmachineonderstel is 45 cm hoog en volgens IKEA getest voor 100 kg.',
    },
  ],
  Inhoud,
};

export default artikel;
