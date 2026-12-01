import Link from 'next/link';
import type { Artikel } from './soort';
import { Bron, Kader, Kop, Lijst, P, Tabel, Tussenkop } from '@/components/advies/Tekst';

// Zoekwoord: wasmachine en droger op 1 groep (590 per maand).
//
// Dit gaat over elektra en dus over veiligheid. De vermogens komen uit
// handleidingen en productbladen van Bosch en AEG (nagelezen op 1 december 2026).
// Over wat de norm NEN 1010 precies voorschrijft zijn de bronnen het niet eens
// en de norm zelf is niet vrij in te zien. Daarom staat er alleen wat zeker is
// (de rekensom) en verwijst de tekst voor de regels naar een installateur.
// Schrijf hier niet bij dat iets "mag" of "verplicht is" zonder de norm te
// hebben gelezen.

function Inhoud() {
  return (
    <>
      <Kop>Hoeveel kan één groep aan?</Kop>
      <P>
        Een gewone groep in de meterkast is beveiligd met 16 ampère. Bij 230 volt is dat 3.680 watt. Vragen de apparaten op die groep samen meer, dan schakelt de beveiliging de groep uit.
      </P>

      <Kop>Hoeveel stroom vragen een wasmachine en een droger?</Kop>
      <P>
        Een wasmachine vraagt de meeste stroom als hij het water verwarmt. Bij een droger hangt het sterk af van het soort:
      </P>
      <Tabel
        koppen={['Apparaat', 'Vermogen', 'Voorbeeld']}
        rijen={[
          ['Wasmachine', '1.900 tot 2.300 watt', 'Handleidingen van AEG en Bosch'],
          ['Condensdroger', 'ongeveer 2.800 watt', 'Productblad van Bosch'],
          ['Warmtepompdroger', 'ongeveer 600 watt', 'Productbladen van Bosch'],
        ]}
      />
      <P>
        Het vermogen van jouw machines staat op het typeplaatje en in de handleiding.
      </P>

      <Kop>De rekensom</Kop>
      <Lijst
        punten={[
          <><strong>Wasmachine en condensdroger:</strong> 2.300 + 2.800 = 5.100 watt. Dat is meer dan 3.680 watt. Draaien ze tegelijk op één groep, dan valt de groep uit.</>,
          <><strong>Wasmachine en warmtepompdroger:</strong> 2.300 + 600 = 2.900 watt. Dat past binnen 3.680 watt, zolang er op die groep niets anders aan staat.</>,
        ]}
      />
      <P>
        Op dezelfde groep zitten vaak nog andere stopcontacten of lampen. Wat daar aan staat telt mee.
      </P>

      <Kop>Wat is het advies?</Kop>
      <P>
        Geef de wasmachine en de droger elk een eigen groep. Dan kunnen ze altijd tegelijk draaien en wordt geen leiding zwaar belast. In nieuwere woningen is dat meestal al zo geregeld: in de meterkast staan dan aparte groepen voor de wasmachine en de droger.
      </P>
      <Kader titel="Vraag een installateur wat voor jouw woning geldt">
        <P>
          De regels voor de elektrische installatie staan in de norm NEN 1010. Wat die precies voorschrijft hangt af van de versie en van de vraag of het om nieuwbouw of een bestaande woning gaat. Een erkend installateur kan zien hoe jouw meterkast is ingedeeld en een groep bijplaatsen als dat nodig is.
        </P>
      </Kader>

      <Kop>Hoe weet je of ze op één groep zitten?</Kop>
      <Lijst
        punten={[
          'Kijk in de meterkast of er groepen zijn met het opschrift wasmachine en droger.',
          'Schakel één groep uit en kijk welke van de twee stopcontacten geen stroom meer heeft.',
          'Valt de stroom uit als beide machines tegelijk draaien? Dan zitten ze waarschijnlijk op dezelfde groep en is die overbelast.',
        ]}
      />
      <Tussenkop>Wat als ze op één groep zitten?</Tussenkop>
      <Lijst
        punten={[
          'Laat de machines na elkaar draaien in plaats van tegelijk.',
          'Laat een installateur een extra groep aanleggen.',
          'Gebruik geen verlengsnoer of stekkerdoos om een machine op een ander stopcontact aan te sluiten; fabrikanten verbieden dat in de handleiding.',
        ]}
      />
      <Bron>
        Bronnen: handleidingen en productbladen van Bosch en AEG (vermogens), Elektramat (capaciteit van een groep) en de handleidingen van Bosch en Miele (geen verlengsnoer), bekeken op 1 december 2026.
      </Bron>

      <Kop>Twee machines in één kast</Kop>
      <P>
        Zet je wasmachine en droger samen in een kast, naast elkaar of op elkaar, dan heb je bij de kast twee stopcontacten met randaarde nodig. Regel dat voordat de kast er staat: daarna kom je er minder makkelijk bij. Achter de machines is in onze kasten 8 cm ruimte voor de slangen en de snoeren.
      </P>
      <P>
        Welke opstelling bij jouw ruimte past lees je bij <Link href="/wasmachine-droger-kast">kast voor wasmachine en droger</Link>. Hoe je de machines aansluit op water en afvoer staat in <Link href="/advies/wasmachine-aansluiten">wasmachine aansluiten</Link>.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'wasmachine-en-droger-op-1-groep',
  zoekwoord: 'wasmachine en droger op 1 groep',
  titel: 'Wasmachine en droger op 1 groep: kan dat?',
  metaTitel: 'Wasmachine en droger op 1 groep: kan dat?',
  omschrijving: 'Wasmachine en droger op 1 groep: met een condensdroger valt de groep uit, met een warmtepompdroger past het meestal. De rekensom en het advies op een rij.',
  intro: 'Een wasmachine en droger op 1 groep aansluiten gaat vaak mis: samen vragen ze meer stroom dan één groep kan leveren, en dan valt de groep uit. Of het bij jou past hangt vooral af van het soort droger. Hieronder staat de rekensom.',
  kort: 'De rekensom per soort droger, en hoe je ziet of je machines op één groep zitten.',
  foto: { src: '/kasten/hero-zij.jpg', alt: 'Wasmachine en droger naast elkaar in een wasmachinekast', width: 1200, height: 1200 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 3,
  kasten: ['wasmachinekast-dubbel-1-0', 'wasmachinekast-dubbel-2-0', 'wasmachinekast-stapel-1-0'],
  kastenKop: 'Kasten voor wasmachine en droger',
  vragen: [
    {
      vraag: 'Hoeveel watt kan één groep aan?',
      antwoord: 'Een groep van 16 ampère kan bij 230 volt 3.680 watt leveren.',
    },
    {
      vraag: 'Kunnen een wasmachine en een warmtepompdroger op één groep?',
      antwoord: 'Qua vermogen past dat meestal: een wasmachine vraagt ongeveer 2.300 watt en een warmtepompdroger ongeveer 600 watt, samen 2.900 watt. Er mag dan niets anders op die groep aan staan. Een eigen groep per machine blijft het advies.',
    },
    {
      vraag: 'Waarom valt de stroom uit als de wasmachine en droger tegelijk draaien?',
      antwoord: 'Dan zitten ze waarschijnlijk op dezelfde groep en vragen ze samen meer dan 3.680 watt. Een wasmachine en een condensdroger komen samen op ongeveer 5.100 watt.',
    },
  ],
  Inhoud,
};

export default artikel;
