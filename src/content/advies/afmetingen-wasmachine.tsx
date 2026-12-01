import Link from 'next/link';
import type { Artikel } from './soort';
import { Bron, Kader, Kop, Lijst, P, Tabel, Tussenkop } from '@/components/advies/Tekst';

// Zoekwoord: afmetingen wasmachine (880 per maand), samen met hoogte wasmachine
// (1.600), hoe hoog is een wasmachine (880) en hoe breed is een wasmachine (1.300).
// Bewust één artikel: de antwoorden zijn dezelfde drie maten, dus losse artikelen
// zouden dubbele inhoud geven. Elke vraag heeft hier een eigen tussenkop.
//
// De maten komen uit handleidingen van fabrikanten en van de Consumentenbond en
// Coolblue (nagelezen op 1 december 2026). De binnenmaat van het machinevak in
// onze kasten is niet bekend; daarom staat er dat je bij een diepe machine eerst
// contact opneemt.

function Inhoud() {
  return (
    <>
      <Kop>De standaardmaten in één tabel</Kop>
      <Tabel
        koppen={['', 'Hoogte', 'Breedte', 'Diepte']}
        rijen={[
          ['Wasmachine (voorlader)', '85 cm', '60 cm', '55 tot 70 cm'],
          ['Wasmachine (bovenlader)', '90 cm', '40 cm', '60 cm'],
          ['Droger', '85 cm', '60 cm', '55 tot 70 cm'],
        ]}
      />
      <P>
        De hoogte en de breedte zijn bij bijna alle voorladers gelijk. De diepte verschilt wel per model, en dat is de maat waar het bij een kast of nis op aankomt.
      </P>

      <Kop>Hoe hoog is een wasmachine?</Kop>
      <P>
        De hoogte van een wasmachine met de deur aan de voorkant is 85 cm. Een bovenlader, waar de klep bovenop zit, is ongeveer 90 cm hoog. Een droger is net als een voorlader 85 cm hoog.
      </P>
      <P>
        Wil je de machine onder een aanrechtblad zetten, dan heb je een model nodig dat daarvoor gemaakt is: inbouwmodellen zijn ongeveer 82 cm hoog. Of je bij een gewone machine het bovenblad mag verwijderen verschilt per merk; kijk dat na in de handleiding.
      </P>

      <Kop>Hoe breed is een wasmachine?</Kop>
      <P>
        Een voorlader is 60 cm breed. Een bovenlader is met 40 cm een stuk smaller en past daardoor in een smalle hoek. Houd aan de zijkanten een paar centimeter vrij: reken op 2 tot 2,5 cm per kant.
      </P>

      <Kop>Hoe diep is een wasmachine?</Kop>
      <P>
        De diepte loopt uiteen van ongeveer 55 tot 70 cm. Hoe groter de trommel, hoe dieper de machine. Samsung noemt voor zijn machines van 8 tot 10 kilo een diepte van 55 tot 60 cm, en voor 11 of 12 kilo 60 tot 65 cm.
      </P>
      <Kader titel="Let op de diepte met deur">
        <P>
          De maat in de winkel is vaak de kast van de machine zonder wat uitsteekt. De deur, de knoppen en de aansluitingen aan de achterkant komen daar nog bij. Bij één model dat we nakeken was de kast 59 cm diep en de machine met gesloten deur 63,3 cm. Kijk in de handleiding naar de diepte inclusief deur.
        </P>
      </Kader>

      <Kop>Hoeveel ruimte heb je rondom nodig?</Kop>
      <Lijst
        punten={[
          <><strong>Achter de machine:</strong> 5 tot 10 cm voor de slangen en de afvoer.</>,
          <><strong>Aan de zijkanten:</strong> 2 tot 2,5 cm per kant.</>,
          <><strong>Voor de machine:</strong> genoeg om de deur helemaal te openen en ervoor te kunnen staan.</>,
        ]}
      />

      <Kop>Wasmachine en droger op elkaar: hoe hoog wordt dat?</Kop>
      <P>
        Twee machines van 85 cm zijn samen 170 cm hoog. Een tussenstuk maakt dat nog 3 tot 8 cm hoger. Meer daarover lees je in <Link href="/advies/stapelkit-wasmachine-droger">stapelkit voor wasmachine en droger</Link>.
      </P>
      <Bron>
        Bronnen: Consumentenbond (afmetingen wasmachine; installeren en plaatsen), Coolblue (afmetingen wasmachine en wasdroger), Samsung (welke maat wasmachine) en handleidingen van Bosch, Miele en AEG, bekeken op 1 december 2026.
      </Bron>

      <Kop>Welke maten heeft een wasmachinekast?</Kop>
      <P>
        Een wasmachinekast moet om de machine heen passen, dus hij is groter dan de machine zelf. Onze kasten hebben deze buitenmaten:
      </P>
      <Tabel
        koppen={['Kast', 'Breedte', 'Hoogte', 'Diepte']}
        rijen={[
          ['Voor één machine', 'vanaf 67,5 cm', '162 of 200 cm', '67,5 cm'],
          ['Wasmachine en droger naast elkaar', 'vanaf 135 cm', '162 of 200 cm', '67,5 cm'],
          ['Wasmachine en droger op elkaar', 'vanaf 68 cm', '200 cm', '67,5 cm'],
        ]}
      />
      <P>
        Achter de machine is in de kast standaard 8 cm ruimte voor de aan- en afvoer. Heb je een diepe machine, dieper dan 60 cm, <Link href="/contact">neem dan even contact op</Link> voordat je bestelt. Dan kijken we met je mee of hij past.
      </P>
      <Tussenkop>Vergeet het gewicht niet</Tussenkop>
      <P>
        Naast de maten telt het gewicht. Twee handleidingen die we nakeken noemen 83 en ongeveer 90 kilo voor een wasmachine. Onze kasten voor één machine en de stapelkasten dragen 120 kg, de kasten voor twee machines naast elkaar 240 kg. Het gewicht van jouw machine staat in de handleiding.
      </P>
      <P>
        Weet je de maten van je ruimte en je machines? Bekijk dan de <Link href="/wasmachinekasten">wasmachinekasten</Link>, of zet in de <Link href="/samenstellen">samensteller</Link> zelf kasten naast elkaar tot het past.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'afmetingen-wasmachine',
  zoekwoord: 'afmetingen wasmachine',
  titel: 'Afmetingen wasmachine: hoogte, breedte en diepte',
  metaTitel: 'Afmetingen wasmachine: hoogte, breedte en diepte',
  omschrijving: 'De afmetingen van een wasmachine: 85 cm hoog, 60 cm breed en 55 tot 70 cm diep. Met de maten van een droger, de ruimte rondom en wat past in een kast.',
  intro: 'De afmetingen van een wasmachine zijn bij de meeste modellen gelijk: 85 cm hoog en 60 cm breed. Alleen de diepte verschilt, van ongeveer 55 tot 70 cm. Hieronder staan de maten van wasmachines en drogers op een rij, met de ruimte die je eromheen nodig hebt.',
  kort: 'Hoe hoog, breed en diep een wasmachine en droger zijn, en hoeveel ruimte je eromheen nodig hebt.',
  foto: { src: '/kasten/slide-licht.jpg', alt: 'Wasmachinekast met wasmachine en droger en een uittrekbare plank met wasmand', width: 1600, height: 1289 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 4,
  kasten: ['wasmachinekast-enkel-4-0', 'wasmachinekast-dubbel-1-0', 'wasmachinekast-stapel-1-0'],
  kastenKop: 'Kasten voor je wasmachine',
  vragen: [
    {
      vraag: 'Wat is de standaardmaat van een wasmachine?',
      antwoord: 'Een wasmachine met de deur aan de voorkant is 85 cm hoog en 60 cm breed. De diepte ligt tussen de 55 en 70 cm. Een bovenlader is ongeveer 90 cm hoog en 40 cm breed.',
    },
    {
      vraag: 'Hoeveel ruimte moet er achter een wasmachine zitten?',
      antwoord: 'Reken op 5 tot 10 cm achter de machine voor de slangen en de afvoer, en 2 tot 2,5 cm aan elke zijkant.',
    },
    {
      vraag: 'Zijn alle wasmachines even groot?',
      antwoord: 'In hoogte en breedte bijna wel: 85 bij 60 cm. De diepte verschilt, van ongeveer 55 tot 70 cm. Machines met een grotere trommel zijn dieper.',
    },
    {
      vraag: 'Is een droger even groot als een wasmachine?',
      antwoord: 'Ja, een droger is ook 85 cm hoog en 60 cm breed. De diepte ligt tussen de 55 en 70 cm.',
    },
  ],
  Inhoud,
};

export default artikel;
