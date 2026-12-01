import Link from 'next/link';
import type { Artikel } from './soort';
import { Kader, Kop, Lijst, P, Stappen, Tabel, Tussenkop } from '@/components/advies/Tekst';

// Zoekwoord: bijkeuken kasten (880 per maand) + kastenwand bijkeuken (720).

function Inhoud() {
  return (
    <>
      <Kop>Begin bij de machines</Kop>
      <P>
        In de meeste bijkeukens zijn de wasmachine en de droger de grootste dingen in de ruimte. Bepaal daarom eerst waar die komen te staan; de rest van de bijkeuken kasten bouw je daaromheen. De plek ligt meestal al vast door de wateraansluiting, de afvoer en het stopcontact.
      </P>
      <P>
        Er zijn drie opstellingen:
      </P>
      <Tabel
        koppen={['Opstelling', 'Breedte', 'Wanneer']}
        rijen={[
          ['Naast elkaar', 'vanaf 135 cm', 'Je hebt een lange wand en wilt beide machines op werkhoogte.'],
          ['Op elkaar', 'vanaf 68 cm', 'De bijkeuken is smal en je wilt vloer overhouden.'],
          ['Eén machine', 'vanaf 67,5 cm', 'Je hebt alleen een wasmachine, of de droger staat ergens anders.'],
        ]}
      />
      <P>
        De 68 cm is de losse stapelkast uit de <Link href="/samenstellen">samensteller</Link>; de vaste stapelkasten hebben er een kast naast en beginnen bij 117,5 cm. Meer over de eerste twee opstellingen lees je bij de <Link href="/wasmachine-droger-kast">kasten voor wasmachine en droger</Link>.
      </P>

      <Kop>Een kastenwand in de bijkeuken</Kop>
      <P>
        Een kastenwand in de bijkeuken is één doorlopende rij kasten van muur tot muur, met de machines erin. Dat oogt rustiger dan losse kasten en een losse wasmachine, en je gebruikt de hele wand, ook de hoogte.
      </P>
      <Tussenkop>Zo meet je de wand op</Tussenkop>
      <Stappen
        stappen={[
          'Meet de breedte van de wand op drie hoogtes: onderaan, halverwege en bovenaan. Reken met de kleinste maat; muren staan zelden helemaal recht.',
          'Meet de hoogte tot het plafond, en let op een schuin dak, een balk of een verlaagd plafond.',
          'Teken in waar de kraan, de afvoer, het stopcontact, de meterkast en een eventueel raam zitten.',
          'Kijk of de deur van de bijkeuken en de deuren van de machines nog open kunnen als de kasten er staan.',
        ]}
      />
      <Tussenkop>Vaste opstelling of zelf samenstellen</Tussenkop>
      <P>
        Voor een wand tot ongeveer 3,35 meter is er vaak een vaste opstelling die past: de <Link href="/wasmachinekasten/dubbel">dubbele wasmachinekasten</Link> zijn 135 tot 235 cm breed, en met extra zijkasten 235 tot 335 cm. Past dat net niet, dan zet je in de <Link href="/samenstellen">samensteller</Link> losse kasten van 50 en 68 cm breed naast elkaar tot de wand vol is. Je ziet de totale breedte en hoogte terwijl je bouwt.
      </P>
      <Kader titel="Reken ruimte in voor de zijkanten">
        <P>
          Zet een kastenwand niet tot op de millimeter klem tussen twee muren. Houd aan elke kant een paar centimeter over; die naad werk je af met een passtuk of een kitrand. Zo krijg je de kasten ook nog op hun plek.
        </P>
      </Kader>

      <Kop>Welke kasten zet je in een bijkeuken?</Kop>
      <P>
        Naast de kast voor de machines zijn dit de bijkeuken kasten die je het meest gebruikt:
      </P>
      <Lijst
        punten={[
          <><strong>Hoge kast met deur:</strong> voor schoonmaakspullen en de voorraad. Achter een deur blijft het netjes.</>,
          <><strong>Open kast:</strong> voor wasmanden, handdoeken en dingen die je vaak pakt.</>,
          <><strong>Lage onderkast met aanrechtblad:</strong> een werkvlak om de was te vouwen en te sorteren. Het blad koop je er los bij.</>,
          <><strong>Bovenkasten:</strong> voor wasmiddel en schoonmaakmiddelen, buiten bereik van kinderen.</>,
        ]}
      />
      <P>
        Al deze kasten zitten in de samensteller, in dezelfde kleur en met dezelfde grepen als de kast voor de machines. Zo wordt het één geheel.
      </P>

      <Kop>Waar let je op in een bijkeuken?</Kop>
      <Tussenkop>Vocht</Tussenkop>
      <P>
        In een bijkeuken wordt gewassen, gedroogd en soms gedweild. Kies kasten met een afwerking die tegen vocht kan, en zorg dat de ruimte kan ventileren, zeker met een droger. Onze kasten hebben een melamine afwerking die tegen vocht bestand is.
      </P>
      <Tussenkop>Gewicht en trillingen</Tussenkop>
      <P>
        Een wasmachine is zwaar en beweegt tijdens het centrifugeren. Zet een machine daarom alleen op een kast die daarvoor gemaakt is. De kasten voor één machine en de stapelkasten dragen 120 kg, de dubbele kasten 240 kg. Ze hebben antitrilpootjes en een kiepzekering, en je maakt ze vast aan de muur.
      </P>
      <Tussenkop>Aansluitingen bereikbaar houden</Tussenkop>
      <P>
        Je moet nog bij de kraan en de afvoer kunnen. Achter de machine is in onze kasten standaard 8 cm ruimte voor de aan- en afvoer. Hoe je een machine aansluit lees je in <Link href="/advies/wasmachine-aansluiten">wasmachine aansluiten</Link>.
      </P>
      <Tussenkop>Kleur</Tussenkop>
      <P>
        Wit maakt een kleine bijkeuken lichter en ruimer. Antraciet staat mooi in een grotere ruimte of bij een donkere vloer, en vlekken vallen minder op.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'bijkeuken-kasten',
  zoekwoord: 'bijkeuken kasten',
  titel: 'Bijkeuken kasten: zo richt je een kastenwand in',
  metaTitel: 'Bijkeuken kasten: zo richt je een kastenwand in',
  omschrijving: 'Bijkeuken kasten kiezen begint bij de wasmachine en droger. Zo meet je de wand op, bouw je een kastenwand in de bijkeuken en voorkom je fouten.',
  intro: 'Bijkeuken kasten moeten veel kwijt in weinig ruimte: de wasmachine, de droger, wasmanden, schoonmaakspullen en vaak ook de voorraad. Met een goede indeling wordt het een ruimte waar alles een plek heeft. In dit artikel lees je waar je begint, hoe je de wand opmeet en welke kasten je nodig hebt.',
  kort: 'Waar je begint, hoe je de wand opmeet en welke kasten je nodig hebt.',
  foto: { src: '/kasten/banner.jpg', alt: 'Kastenwand met wasmachine en droger in een bijkeuken', width: 2560, height: 1086 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 4,
  kasten: ['wasmachinekast-dubbel-8-0', 'wasmachinekast-dubbel-2-0-plus', 'wasmachinekast-stapel-3-0'],
  kastenKop: 'Kasten voor in de bijkeuken',
  vragen: [
    {
      vraag: 'Hoe diep zijn bijkeuken kasten voor een wasmachine?',
      antwoord: 'Onze wasmachinekasten zijn 67,5 cm diep. Dat is dieper dan een gewone keukenkast, omdat de machine erin moet passen met ruimte erachter voor de aan- en afvoer.',
    },
    {
      vraag: 'Kan ik een kastenwand in de bijkeuken zelf plaatsen?',
      antwoord: 'Ja. De kasten worden gedemonteerd geleverd met een handleiding en passen met een plug-and-play systeem in elkaar. Zet ze waterpas en maak ze vast aan de muur.',
    },
    {
      vraag: 'Hoe hoog wordt een kastenwand?',
      antwoord: 'De kasten zijn 162 of 200 cm hoog. Met een extra hoge bovenkast wordt een kast van 200 cm 38 cm hoger: 238 cm.',
    },
  ],
  Inhoud,
};

export default artikel;
