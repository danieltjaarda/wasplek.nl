import Link from 'next/link';
import type { Artikel } from './soort';
import { Bron, Kader, Kop, Lijst, P, Tabel, Tussenkop } from '@/components/advies/Tekst';
import Vanaf from '@/components/advies/Vanaf';

// Zoekwoord: stapelkit wasmachine droger (1.600 per maand).
// De feiten komen van de Consumentenbond, Coolblue, Siemens en handleidingen van
// Bosch en Miele (nagelezen op 1 december 2026). De prijzen zijn van die dag.

function Inhoud() {
  return (
    <>
      <Kop>Wat is een stapelkit?</Kop>
      <P>
        Een stapelkit, ook wel tussenstuk genoemd, is een frame dat je tussen de wasmachine en de droger legt. Het houdt de droger op zijn plek, zodat hij niet van de wasmachine af kan schuiven als die centrifugeert. Sommige stapelkits hebben een uitschuifplank waar je de wasmand op zet.
      </P>
      <P>
        Een stapelkit kost ongeveer € 40 tot € 110 (prijzen van december 2026).
      </P>

      <Kop>De droger hoort altijd boven</Kop>
      <P>
        Zet de droger op de wasmachine en nooit andersom. Een wasmachine is veel zwaarder en beweegt meer; onderop staat hij stabiel.
      </P>

      <Kop>Universeel of van het merk?</Kop>
      <P>
        Er zijn stapelkits van de fabrikant van je machines en universele stapelkits die op de meeste machines passen. Fabrikanten zijn hier strenger dan winkels:
      </P>
      <Lijst
        punten={[
          'Bosch schrijft in de handleiding dat je een droger alleen met de verbindingsset van de fabrikant op een wasmachine mag stapelen, en dat je geen machines van verschillende merken of met een andere breedte of diepte op elkaar zet.',
          'Miele schrijft dat er een specifiek tussenstuk nodig is.',
        ]}
      />
      <P>
        Kijk daarom eerst in de handleiding van je eigen machines wat de fabrikant toestaat.
      </P>

      <Kop>Waar moet je op letten?</Kop>
      <Lijst
        punten={[
          <><strong>De maten van beide machines.</strong> Het veiligst is een droger die even breed en diep is als de wasmachine eronder. Of een afwijkende maat mag, staat in de handleiding.</>,
          <><strong>De totale hoogte.</strong> Twee machines zijn samen 170 cm hoog; een tussenstuk maakt dat 3 tot 8 cm hoger. De knoppen van de droger zitten dan hoog.</>,
          <><strong>Een stevige, vlakke vloer.</strong> Het gewicht van twee machines staat op één plek.</>,
          <><strong>Niet op een verhoger.</strong> Bosch waarschuwt in de handleiding dat een toren van wasmachine en droger op een verhoging kan kantelen.</>,
        ]}
      />
      <Kader titel="Niet doen: stapelen zonder tussenstuk">
        <P>
          Zonder tussenstuk kan de droger verschuiven. Een losse plank is volgens de Consumentenbond meestal geen veilige vervanging voor een stapelkit.
        </P>
      </Kader>
      <Bron>
        Bronnen: Consumentenbond (afmetingen wasmachine; wasdroger aansluiten), Coolblue (wat is een tussenstuk), Siemens (stapelbare wasmachine en droger) en handleidingen van Bosch en Miele, bekeken op 1 december 2026.
      </Bron>

      <Kop>Stapelkit of stapelkast?</Kop>
      <P>
        Er is nog een manier om wasmachine en droger op elkaar te zetten: een stapelkast. Daarin staan de machines niet óp elkaar. De droger staat op een eigen plank in de kast, boven de wasmachine; het frame van de kast draagt hem.
      </P>
      <Tabel
        koppen={['', 'Stapelkit', 'Stapelkast']}
        rijen={[
          ['Waar staat de droger op', 'Op de wasmachine', 'Op een eigen plank in de kast'],
          ['Tussenstuk nodig', 'Ja', 'Nee'],
          ['Opbergruimte', 'Geen', 'Lade, zijkast of bovenkast, per model'],
          ['Uittrekbare plank', 'Bij sommige stapelkits', 'Ja, bij de kasten uit de Stapel-serie'],
          ['Breedte', '60 cm (de machines zelf)', '68 cm los, of 117,5 cm en breder met een kast ernaast'],
          ['Prijs', '€ 40 tot € 110', <>Los vanaf <Vanaf onderdeel="WDLT" />, met een kast ernaast vanaf <Vanaf serie="Stapel" /></>],
        ]}
      />
      <Tussenkop>Wanneer een stapelkit</Tussenkop>
      <P>
        Als je zo weinig mogelijk wilt uitgeven, de machines op elkaar passen en je geen opbergruimte nodig hebt. Een stapelkit neemt ook geen extra breedte in.
      </P>
      <Tussenkop>Wanneer een stapelkast</Tussenkop>
      <P>
        Als je de machines netjes in één meubel wilt, met een plek voor wasmiddel en wasmanden, en met een uittrekbare plank om de was op te vouwen. De stapelkasten dragen 120 kg; tel het gewicht van je wasmachine en droger bij elkaar op om te zien of dat past. Bekijk de kasten voor <Link href="/wasmachinekasten/stapel">wasmachine en droger op elkaar</Link>. De losse stapelkast zonder kast ernaast kies je in de <Link href="/samenstellen">samensteller</Link>.
      </P>
      <P>
        Heb je de breedte om de machines naast elkaar te zetten, dan staan ze in een <Link href="/wasmachinekasten/dubbel">dubbele wasmachinekast</Link> allebei op werkhoogte. Het verschil tussen de twee opstellingen staat bij <Link href="/wasmachine-droger-kast">kast voor wasmachine en droger</Link>.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'stapelkit-wasmachine-droger',
  zoekwoord: 'stapelkit wasmachine droger',
  titel: 'Stapelkit voor wasmachine en droger: wat heb je nodig?',
  metaTitel: 'Stapelkit wasmachine droger: wat heb je nodig?',
  omschrijving: 'Een stapelkit voor wasmachine en droger houdt de droger veilig op de wasmachine. Wat het is, wat het kost, waar je op let en wanneer een stapelkast beter past.',
  intro: 'Met een stapelkit voor wasmachine en droger zet je de droger veilig boven op de wasmachine. Dat spaart vloerruimte in een kleine wasruimte. Hier lees je wat een stapelkit is, welke je nodig hebt, waar je op moet letten en wat het verschil is met een stapelkast.',
  kort: 'Wat een stapelkit is, welke je nodig hebt en wat het verschil is met een stapelkast.',
  foto: { src: '/kasten/sfeer-hoog.jpg', alt: 'Stapelkast met de droger boven de wasmachine', width: 768, height: 1376 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 4,
  kasten: ['wasmachinekast-stapel-1-0', 'wasmachinekast-stapel-2-0', 'wasmachinekast-stapel-3-0'],
  kastenKop: 'Stapelkasten voor wasmachine en droger',
  vragen: [
    {
      vraag: 'Kan ik een droger op een wasmachine zetten zonder stapelkit?',
      antwoord: 'Dat is niet veilig. Zonder tussenstuk kan de droger verschuiven als de wasmachine centrifugeert. Een losse plank is meestal geen veilige vervanging.',
    },
    {
      vraag: 'Past een universele stapelkit op elke wasmachine en droger?',
      antwoord: 'Universele stapelkits passen op de meeste machines, maar fabrikanten als Bosch en Miele schrijven een eigen tussenstuk voor. Kijk in de handleiding van je machines wat is toegestaan.',
    },
    {
      vraag: 'Mag de wasmachine op de droger staan?',
      antwoord: 'Nee. De wasmachine is zwaarder en beweegt meer, dus die staat altijd onderop.',
    },
    {
      vraag: 'Heb ik in een stapelkast een stapelkit nodig?',
      antwoord: 'Nee. In een stapelkast staat de droger op een eigen plank boven de wasmachine; het frame van de kast draagt de droger.',
    },
  ],
  Inhoud,
};

export default artikel;
