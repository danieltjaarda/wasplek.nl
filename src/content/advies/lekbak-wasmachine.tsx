import Link from 'next/link';
import type { Artikel } from './soort';
import { Bron, Kader, Kop, Lijst, P, Tabel, Tussenkop } from '@/components/advies/Tekst';

// Zoekwoord: lekbak wasmachine (4.400 per maand).
// De feiten komen van de Consumentenbond, Coolblue en handleidingen van Bosch en
// Miele; de maten en prijzen van lekbakken uit het aanbod van Praxis en MediaMarkt
// (nagelezen op 1 december 2026). Wij verkopen zelf geen lekbakken; het artikel
// zegt eerlijk dat een gangbare lekbak niet in een wasmachinekast past.

function Inhoud() {
  return (
    <>
      <Kop>Wat is een lekbak voor de wasmachine?</Kop>
      <P>
        Een lekbak is een lage kunststof bak waar je de wasmachine in zet. Lekt er water uit de machine of uit een slang, dan blijft het in de bak staan in plaats van over de vloer te lopen. Zo zie je een lek op tijd en blijft de schade beperkt.
      </P>

      <Kop>Wanneer heb je een lekbak nodig?</Kop>
      <P>
        Een lekbak is vooral nuttig waar lekwater veel schade kan doen:
      </P>
      <Lijst
        punten={[
          'op een verdieping of zolder, waar water door het plafond eronder kan lopen;',
          'op een houten vloer of laminaat;',
          'in een ruimte waar je niet vaak komt, zodat een lek lang onopgemerkt blijft.',
        ]}
      />
      <Tussenkop>Wanneer is een lekbak overbodig?</Tussenkop>
      <P>
        Volgens de Consumentenbond is een losse lekbak overbodig als je wasmachine een bodemsensor heeft: zo'n machine heeft zelf een bak met een sensor die de watertoevoer afsluit als er water in komt. Kijk in de handleiding of jouw machine die beveiliging heeft.
      </P>

      <Kop>Welke maat lekbak?</Kop>
      <P>
        Een wasmachine is 60 cm breed en 55 tot 70 cm diep. De lekbak moet daar ruim omheen passen. Dit zijn gangbare maten:
      </P>
      <Tabel
        koppen={['Maat', 'Voor']}
        rijen={[
          ['65 x 65 x 6 cm', 'Eén machine, lage rand'],
          ['70 x 70 x 10 cm', 'Eén machine, hoge rand'],
        ]}
      />
      <P>
        Een lekbak kost ongeveer € 18 tot € 40 (prijzen van december 2026). Meet eerst de plek op: een bak van 70 bij 70 cm is aan elke kant breder dan de machine. De maten van machines vind je in <Link href="/advies/afmetingen-wasmachine">afmetingen wasmachine</Link>.
      </P>

      <Kop>Waar let je op?</Kop>
      <Lijst
        punten={[
          <><strong>Een lekbak vangt op, hij stopt het lek niet.</strong> Blijft de kraan open, dan loopt de bak over. Gebruik hem daarom samen met een slang met waterbeveiliging; de Consumentenbond noemt die combinatie ook.</>,
          <><strong>Niet samen met trillingsdempers.</strong> Coolblue raadt af een lekbak te combineren met losse trillingsdempers onder de machine.</>,
          <><strong>De machine moet stevig staan.</strong> Alle voeten moeten goed op de bodem van de bak staan, en de machine moet waterpas zijn.</>,
          <><strong>Kijk af en toe in de bak.</strong> Een lekbak helpt alleen als je het water ook ziet.</>,
        ]}
      />
      <Tussenkop>Een wasmachine op een houten vloer</Tussenkop>
      <P>
        Staat de machine op een houten vloer, dan raden fabrikanten een stevige, watervaste plaat onder de machine aan. Bosch noemt een plaat van minimaal 3 cm dik. Dat verdeelt het gewicht en beperkt het trillen.
      </P>
      <Bron>
        Bronnen: Consumentenbond (waterbeveiliging wasmachine), Coolblue (heb ik de juiste vloer voor mijn wasmachine) en de handleiding van Bosch; maten en prijzen uit het aanbod van Praxis en MediaMarkt, bekeken op 1 december 2026.
      </Bron>

      <Kop>Een lekbak en een wasmachinekast</Kop>
      <P>
        In een wasmachinekast staat de machine op hoogte, in een vak in de kast. Een gangbare lekbak van 70 bij 70 cm past daar niet in: onze kasten voor één machine zijn 67,5 cm breed.
      </P>
      <Kader titel="Bescherming tegen lekkage in een kast">
        <P>
          Wil je in een kast bescherming tegen lekkage, kies dan voor een toevoerslang met waterbeveiliging of een machine met bodemsensor. Die sluiten de watertoevoer af; een lekbak vangt alleen op.
        </P>
      </Kader>
      <P>
        Onze kasten hebben een melamine afwerking die tegen vocht kan, en achter de machine is 8 cm ruimte, zodat je bij de slangen kunt. Bekijk de <Link href="/wasmachinekasten/enkel">kasten voor één machine</Link> of alle <Link href="/wasmachinekasten">wasmachinekasten</Link>. Hoe je de slangen goed aansluit lees je in <Link href="/advies/wasmachine-aansluiten">wasmachine aansluiten</Link>.
      </P>
    </>
  );
}

const artikel: Artikel = {
  slug: 'lekbak-wasmachine',
  zoekwoord: 'lekbak wasmachine',
  titel: 'Lekbak voor de wasmachine: wanneer heb je er een nodig?',
  metaTitel: 'Lekbak wasmachine: wanneer nodig en welke maat?',
  omschrijving: 'Een lekbak voor de wasmachine vangt lekwater op. Wanneer je er een nodig hebt, welke maat past, wat het kost en wat je doet als de machine in een kast staat.',
  intro: 'Een lekbak voor de wasmachine vangt water op als de machine of een slang lekt. Dat voorkomt schade aan de vloer of aan het plafond eronder. Hier lees je wanneer een lekbak nuttig is, welke maat je nodig hebt en waar je op let.',
  kort: 'Wanneer een lekbak nuttig is, welke maat je nodig hebt en wat je doet in een kast.',
  foto: { src: '/kasten/sfeer-zolder.jpg', alt: 'Wasmachinekast op een zolder met dakraam', width: 1024, height: 1024 },
  datum: '2026-12-01',
  bijgewerkt: '2026-12-01',
  leestijd: 3,
  kasten: ['wasmachinekast-enkel-4-0', 'wasmachinekast-enkel-2-0', 'wasmachinekast-enkel-5-0'],
  kastenKop: 'Kasten voor één wasmachine',
  vragen: [
    {
      vraag: 'Wat kost een lekbak voor de wasmachine?',
      antwoord: 'Ongeveer € 18 tot € 40 (prijzen van december 2026), afhankelijk van de maat en de hoogte van de rand.',
    },
    {
      vraag: 'Welke maat lekbak heb ik nodig?',
      antwoord: 'Gangbare lekbakken voor één wasmachine zijn 65 x 65 cm of 70 x 70 cm, met een rand van 6 tot 10 cm hoog. Een wasmachine is 60 cm breed en 55 tot 70 cm diep.',
    },
    {
      vraag: 'Heb ik een lekbak nodig als mijn wasmachine een waterbeveiliging heeft?',
      antwoord: 'Volgens de Consumentenbond is een losse lekbak overbodig als de machine een bodemsensor heeft. Zo\'n machine heeft zelf een bak met een sensor die de watertoevoer afsluit.',
    },
    {
      vraag: 'Past een lekbak in een wasmachinekast?',
      antwoord: 'Een gangbare lekbak van 70 x 70 cm past niet in een kast van 67,5 cm breed. Kies in een kast voor een toevoerslang met waterbeveiliging of een machine met bodemsensor.',
    },
  ],
  Inhoud,
};

export default artikel;
