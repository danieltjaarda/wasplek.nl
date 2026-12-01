import Link from 'next/link';
import type { Artikel } from './soort';
import { Bron, Kader, Kop, Lijst, P, Stappen, Tussenkop } from '@/components/advies/Tekst';

// Zoekwoord: wasmachine aansluiten (1.600 per maand), met afvoer wasmachine (1.600).
// De stappen en maten komen uit handleidingen van Bosch, Miele en AEG en van
// Samsung en Coolblue (nagelezen op 1 december 2026). De hoogte van de afvoer
// verschilt per merk; daarom staan de merken erbij en verwijst de tekst naar de
// handleiding van de eigen machine.

function Inhoud() {
  return (
    <>
      <Kop>Wat heb je nodig?</Kop>
      <Lijst
        punten={[
          'een kraan met een schroefdraad van 3/4 inch, de gewone wasmachinekraan;',
          'een afvoer: een afvoerbuis in de muur of een sifon met een aansluiting voor de slang;',
          'een stopcontact met randaarde, dicht bij de machine;',
          'een waterpas en een steeksleutel voor de transportbouten en de voeten.',
        ]}
      />

      <Kop>Wasmachine aansluiten in zes stappen</Kop>
      <Stappen
        stappen={[
          <><strong>Zet de machine op zijn plek.</strong> Kies een vlakke, stevige ondergrond, met de kraan, de afvoer en het stopcontact binnen bereik van de slangen en het snoer.</>,
          <><strong>Haal de transportbouten eruit.</strong> Achter op een nieuwe machine zitten bouten die de trommel vastzetten tijdens het vervoer. Draait de machine met die bouten erin, dan gaat hij kapot. Bewaar ze voor een verhuizing.</>,
          <><strong>Sluit de toevoerslang aan.</strong> Draai de slang met de hand op de kraan en op de machine. Zet de kraan open en kijk of de aansluitingen droog blijven.</>,
          <><strong>Sluit de afvoerslang aan.</strong> Steek de slang in de afvoerbuis of zet hem met een slangklem vast op de sifon. Op welke hoogte dat moet, lees je hieronder.</>,
          <><strong>Zet de machine waterpas.</strong> Draai aan de voeten tot de machine recht staat en alle vier de voeten stevig op de grond staan. Een machine die scheef staat gaat lopen en maakt lawaai.</>,
          <><strong>Steek de stekker in het stopcontact.</strong> Gebruik een stopcontact met randaarde en geen verlengsnoer of stekkerdoos; fabrikanten verbieden dat in de handleiding.</>,
        ]}
      />
      <P>
        Draai daarna een kort programma zonder was en blijf erbij. Zo zie je meteen of alles dicht is en of de machine stil staat.
      </P>

      <Kop>De afvoer van de wasmachine</Kop>
      <P>
        Bij de afvoer van de wasmachine gaat het vaakst iets mis. De machine pompt het water omhoog de afvoer in, en daar zitten grenzen aan.
      </P>
      <Tussenkop>Hoe hoog moet de afvoer zitten?</Tussenkop>
      <P>
        Fabrikanten geven een laagste en een hoogste punt op voor het einde van de afvoerslang:
      </P>
      <Lijst
        punten={[
          'AEG: niet lager dan 60 cm en niet hoger dan 100 cm boven de vloer.',
          'Samsung: een afvoerbuis van 60 tot 90 cm hoog.',
          'Bosch en Miele: de machine pompt het water hooguit 100 cm omhoog.',
        ]}
      />
      <P>
        Zit de afvoer te laag, dan kan het water vanzelf uit de machine weglopen. Zit hij te hoog, dan krijgt de pomp het water niet weg. Houd de maten uit de handleiding van je eigen machine aan.
      </P>
      <Tussenkop>Hoe ver steek je de slang in de afvoerbuis?</Tussenkop>
      <P>
        Niet te ver: ongeveer 10 tot 15 cm. Steekt de slang dieper, dan kan er water terugstromen naar de machine. Zet de slang vast, zodat hij er tijdens het pompen niet uit schiet.
      </P>
      <Tussenkop>Wasmachine en droger op één afvoer</Tussenkop>
      <P>
        Een condensdroger of warmtepompdroger kan zijn water ook op de afvoer lozen. Daar zijn sifons met twee aansluitingen voor. Zo hoef je het waterreservoir van de droger niet meer te legen.
      </P>
      <Bron>
        Bronnen: handleidingen van Bosch, Miele en AEG, Samsung (hoe installeer ik mijn nieuwe wasmachine) en Coolblue (wasmachine aansluiten), bekeken op 1 december 2026.
      </Bron>

      <Kop>Een wasmachine aansluiten in een kast</Kop>
      <P>
        In een wasmachinekast sluit je de machine op dezelfde manier aan. Een paar dingen zijn anders:
      </P>
      <Lijst
        punten={[
          <><strong>De machine staat hoger.</strong> De hoogtes voor de afvoer in de handleiding gaan uit van een machine op de vloer. Staat hij in een kast op hoogte, kijk dan of de afvoerslang nog op de juiste hoogte uitkomt ten opzichte van de machine. Vraag bij twijfel een installateur.</>,
          <><strong>De slangen moeten lang genoeg zijn.</strong> De kraan en de afvoer zitten vaak laag bij de vloer. Meet of de slangen ze halen; er zijn verlengslangen te koop.</>,
          <><strong>Er is ruimte achter de machine.</strong> In onze kasten is standaard 8 cm vrij voor de aan- en afvoer.</>,
          <><strong>Zet eerst de kast vast.</strong> Zet de kast waterpas en maak hem aan de muur vast voordat de machine erin gaat.</>,
        ]}
      />
      <Kader titel="Twee machines?">
        <P>
          Sluit je een wasmachine en een droger aan, dan heb je twee stopcontacten nodig. Of ze samen op één groep kunnen, lees je in <Link href="/advies/wasmachine-en-droger-op-1-groep">wasmachine en droger op 1 groep</Link>.
        </P>
      </Kader>
      <P>
        Zoek je nog een kast? Bekijk de <Link href="/wasmachinekasten">wasmachinekasten</Link> of de <Link href="/wasmachine-droger-kast">kasten voor wasmachine en droger</Link>.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'wasmachine-aansluiten',
  zoekwoord: 'wasmachine aansluiten',
  titel: 'Wasmachine aansluiten: toevoer, afvoer en stroom',
  metaTitel: 'Wasmachine aansluiten: stappen, afvoer en hoogte',
  omschrijving: 'Wasmachine aansluiten in zes stappen: transportbouten, toevoer, de afvoer op de juiste hoogte, waterpas en stroom. Ook voor een machine in een kast.',
  intro: 'Een wasmachine aansluiten kun je zelf: je hebt een kraan, een afvoer en een stopcontact met randaarde nodig. Hieronder staan de zes stappen, met de hoogte van de afvoer van de wasmachine en wat er anders is als de machine in een kast staat.',
  kort: 'De zes stappen, de juiste hoogte van de afvoer en wat er anders is in een kast.',
  foto: { src: '/kasten/sfeer-badkamer.jpg', alt: 'Wasmachinekast in een badkamer naast een wastafel', width: 1024, height: 1024 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 5,
  kasten: ['wasmachinekast-enkel-4-0', 'wasmachinekast-dubbel-1-0', 'wasmachinekast-stapel-2-0'],
  kastenKop: 'Kasten voor je wasmachine',
  vragen: [
    {
      vraag: 'Op welke hoogte moet de afvoer van een wasmachine zitten?',
      antwoord: 'Dat verschilt per merk. AEG noemt 60 tot 100 cm boven de vloer, Samsung 60 tot 90 cm, en Bosch en Miele geven een hoogste punt van 100 cm op. Kijk in de handleiding van je eigen machine.',
    },
    {
      vraag: 'Mag een wasmachine op een verlengsnoer?',
      antwoord: 'Nee. Fabrikanten als Bosch en Miele schrijven in de handleiding dat je geen verlengsnoer of stekkerdoos mag gebruiken. Sluit de machine aan op een stopcontact met randaarde.',
    },
    {
      vraag: 'Wat gebeurt er als ik de transportbouten vergeet?',
      antwoord: 'Dan zit de trommel vast terwijl de machine draait, en gaat de machine kapot. Haal de bouten er altijd uit voordat je de eerste was draait.',
    },
    {
      vraag: 'Welke aansluiting heeft een wasmachinekraan?',
      antwoord: 'De toevoerslang van een wasmachine past op een kraan met een schroefdraad van 3/4 inch.',
    },
  ],
  Inhoud,
};

export default artikel;
