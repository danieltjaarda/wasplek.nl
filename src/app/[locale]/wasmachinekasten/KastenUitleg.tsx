import type { ReactNode } from 'react';
import Link from 'next/link';
import { cmTekst as cm, kastCijfers, type KastProduct } from '@/lib/kastPagina';
import { prijs, type SerieSlug } from '@/lib/kast';
import { artikelVan } from '@/content/advies';

// ============================================================
// Uitleg onder de kasten op een overzichtspagina
// ------------------------------------------------------------
// Elke overzichtspagina (alle kasten, Dubbel, Stapel, Enkel) heeft onder het
// raster een eigen tekst: voor wie de serie is, welke modellen er zijn en
// welke maten. Dat helpt de bezoeker kiezen en geeft zoekmachines per pagina
// eigen inhoud. De getallen (breedtes, hoogtes, vanaf-prijs) komen uit de
// kasten op de pagina, zodat de tekst klopt als het assortiment verandert.
//
// Zoekwoorden: elke pagina heeft één hoofdzoekwoord (zie OVERZICHT_ZOEK in
// src/lib/kast.ts). De andere woorden waarmee mensen hetzelfde zoeken
// (ombouw, ombouwkast, meubel, onderkast, droger op wasmachine) staan hier
// als tussenkop of in de lopende tekst.
// ============================================================

const L = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="font-semibold text-gray-900 underline">{children}</Link>
);

/** De korte inleiding onder de hoofdkop. Het zoekwoord van de pagina staat in de eerste zin. */
export function inleiding(serie?: SerieSlug): string {
  switch (serie) {
    case 'dubbel':
      return 'In een dubbele wasmachinekast staan wasmachine en droger naast elkaar op werkhoogte. Onder elke machine zit een uittrekbare plank voor de wasmand.';
    case 'stapel':
      return 'Wasmachine en droger op elkaar zetten spaart vloerruimte. In een kast uit de Stapel-serie staat de droger in een eigen vak boven de wasmachine, in een stevig frame.';
    case 'enkel':
      return 'Een wasmachinekast voor één machine: je wasmachine of droger staat op werkhoogte, met een uittrekbare plank en opbergruimte eromheen.';
    default:
      return 'Een wasmachinekast is een kast voor je wasmachine en droger: de machines staan op werkhoogte en je wasspullen krijgen een vaste plek. Kies een kant-en-klare opstelling uit drie series, of stel zelf een combinatie samen.';
  }
}

/** Artikelen en pagina's die bij een overzicht horen; een artikel dat (nog) niet bestaat valt weg. */
function leesOok(serie?: SerieSlug): Array<{ href: string; naam: string }> {
  const artikel = (slug: string) => {
    const gevonden = artikelVan(slug);
    return gevonden ? [{ href: `/advies/${gevonden.slug}`, naam: gevonden.titel }] : [];
  };
  switch (serie) {
    case 'dubbel':
      return [{ href: '/wasmachine-droger-kast', naam: 'Kast voor wasmachine en droger: naast elkaar of op elkaar?' }, ...artikel('afmetingen-wasmachine'), ...artikel('wasmachine-en-droger-op-1-groep')];
    case 'stapel':
      return [{ href: '/wasmachine-droger-kast', naam: 'Kast voor wasmachine en droger: naast elkaar of op elkaar?' }, ...artikel('stapelkit-wasmachine-droger'), ...artikel('afmetingen-wasmachine')];
    case 'enkel':
      return [{ href: '/wasmachine-verhoger', naam: 'Wasmachine verhoger: losse verhoger of een kast?' }, ...artikel('afmetingen-wasmachine'), ...artikel('lekbak-wasmachine')];
    default:
      return [...artikel('ikea-wasmachinekast'), ...artikel('bijkeuken-kasten'), ...artikel('afmetingen-wasmachine'), ...artikel('wasmachine-aansluiten')];
  }
}

export default function KastenUitleg({ serie, standaard, plus }: { serie?: SerieSlug; standaard: KastProduct[]; plus: KastProduct[] }) {
  const s = kastCijfers(standaard);
  const p = kastCijfers(plus);
  const hoogtes = s.hoogtes.map(cm).join(' of ');
  const breedte = s.smalste === s.breedste ? `${cm(s.smalste)} cm` : `${cm(s.smalste)} tot ${cm(s.breedste)} cm`;

  // Elk blok: een kop en een alinea.
  const blokken: Array<{ kop: string; tekst: ReactNode }> = [];
  let titel: ReactNode;

  if (serie === 'dubbel') {
    titel = <>De <span className="playfair-italic">dubbele</span> wasmachinekast in het kort</>;
    blokken.push(
      {
        kop: 'Wasmachine en droger naast elkaar',
        tekst: <>Een dubbele wasmachinekast is voor wie een wasmachine én een droger heeft en genoeg muurbreedte: de smalste kast uit de Dubbel-serie is {cm(s.smalste)} cm breed. Heb je die breedte niet, dan kunnen <L href="/wasmachinekasten/stapel">wasmachine en droger op elkaar</L> in de Stapel-serie.</>,
      },
      {
        kop: `${s.aantal} modellen`,
        tekst: <>De serie loopt van de Dubbel 1.0, een lage kast met opbergruimte onderin, tot de Dubbel 8.0 met kasten onder, boven, links en rechts van de machines. De 3.0 en 5.0 hebben een zijkast links of rechts, de 7.0 aan beide kanten. De modellen 2.0, 4.0, 6.0 en 8.0 zijn 200 cm hoog en hebben bovenkasten; de andere zijn 162 cm hoog.</>,
      },
      {
        kop: 'Maten en draagvermogen',
        tekst: <>De kasten zijn {breedte} breed en 67,5 cm diep. Elke Dubbel-kast draagt {s.draagt}, genoeg voor een wasmachine en een droger samen. Met extra zijkasten wordt een kast 100 cm breder: {cm(p.smalste)} tot {cm(p.breedste)} cm.</>,
      },
      {
        kop: 'Ombouw voor wasmachine en droger',
        tekst: <>Zoek je een ombouw voor wasmachine en droger en twijfel je nog tussen naast elkaar en op elkaar? Bij de <L href="/wasmachine-droger-kast">kasten voor wasmachine en droger</L> staan beide opstellingen naast elkaar, met de maten en prijzen.</>,
      },
    );
  } else if (serie === 'stapel') {
    titel = <>Wasmachine en droger <span className="playfair-italic">op elkaar</span> in het kort</>;
    blokken.push(
      {
        kop: 'Voor wie',
        tekst: <>Voor een kleine wasruimte waar twee machines naast elkaar niet passen. Heb je wel de breedte, dan staan beide machines in een <L href="/wasmachinekasten/dubbel">dubbele wasmachinekast</L> op werkhoogte.</>,
      },
      {
        kop: 'Droger op de wasmachine, zonder stapelkit',
        tekst: <>Zet je de droger los op de wasmachine, dan heb je een stapelkit nodig. In een kast uit de Stapel-serie draagt het frame de droger: hij staat in een eigen vak boven de wasmachine. Op de uittrekbare plank vouw of sorteer je de was.</>,
      },
      {
        kop: `${s.aantal} modellen`,
        tekst: <>De Stapel 1.0 is de basis, met een uittrekbare plank om de was op te vouwen. De Stapel 2.0 heeft daarbij een ruime lade onderin. De Stapel 3.0 heeft de lade én een extra kast aan de zijkant.</>,
      },
      {
        kop: 'Maten en draagvermogen',
        tekst: <>Alle Stapel-kasten zijn {hoogtes} cm hoog en 67,5 cm diep; de breedte is {breedte}. Een Stapel-kast draagt {s.draagt}. Met extra zijkasten wordt de kast 100 cm breder. Heb je minder breedte, dan is de stapelkast in de <L href="/samenstellen">samensteller</L> ook los te kiezen: 68 cm breed.</>,
      },
    );
  } else if (serie === 'enkel') {
    titel = <>De wasmachinekast voor <span className="playfair-italic">één machine</span> in het kort</>;
    blokken.push(
      {
        kop: 'Voor wie',
        tekst: <>Voor wie één machine heeft, of een wasmachine en droger die niet bij elkaar staan. Twee machines in één kast vind je bij de <L href="/wasmachine-droger-kast">kasten voor wasmachine en droger</L>.</>,
      },
      {
        kop: `${s.aantal} modellen`,
        tekst: <>De smalste kast is de Enkel 4.0 van {cm(s.smalste)} cm breed. De 1.0, 2.0 en 3.0 hebben meer opbergruimte onder of naast de machine. De 5.0, 6.0 en 7.0 zijn 200 cm hoog en hebben een zijkast met een ingebouwd wasmandsysteem.</>,
      },
      {
        kop: 'Maten en draagvermogen',
        tekst: <>De kasten zijn {breedte} breed, {hoogtes} cm hoog en 67,5 cm diep. Een Enkel-kast draagt {s.draagt}. Met extra zijkasten wordt de kast 100 cm breder.</>,
      },
      {
        kop: 'Wasmachine verhoger of kast?',
        tekst: <>Wil je vooral dat de wasmachine hoger staat? Een Enkel-kast doet wat een wasmachine verhoger doet, met opbergruimte erbij. Wat het verschil is en wanneer een losse verhoger genoeg is, lees je bij <L href="/wasmachine-verhoger">wasmachine verhoger</L>.</>,
      },
    );
  } else {
    titel = <>Welke <span className="playfair-italic">wasmachinekast</span> past bij jou?</>;
    blokken.push(
      {
        kop: 'Drie series',
        tekst: <>In een <L href="/wasmachinekasten/dubbel">dubbele wasmachinekast</L> staan wasmachine en droger naast elkaar. In de Stapel-serie staan <L href="/wasmachinekasten/stapel">wasmachine en droger op elkaar</L>, wat vloerruimte spaart. De Enkel-serie is een <L href="/wasmachinekasten/enkel">kast voor één machine</L>. Elke serie loopt van een compacte basiskast tot een uitvoering met kasten rondom.</>,
      },
      {
        kop: 'Wasmachine ombouw, ombouwkast of wasmachinemeubel',
        tekst: <>Een wasmachinekast wordt ook wasmachine ombouw, ombouwkast of wasmachinemeubel genoemd. Het is steeds hetzelfde: een kast om je wasmachine heen, die de machine op werkhoogte zet en er opbergruimte bij geeft. Een ombouw voor twee machines vind je bij de <L href="/wasmachine-droger-kast">kasten voor wasmachine en droger</L>.</>,
      },
      {
        kop: 'Onderkast voor de wasmachine',
        tekst: <>In de Dubbel- en Enkel-kasten staat de machine op een onderkast met een uittrekbare plank voor de wasmand en daaronder een lade of opbergvak. Daardoor hoef je niet te bukken bij het in- en uitladen. Wil je alleen de machine hoger zetten, lees dan over de <L href="/wasmachine-verhoger">wasmachine verhoger</L>.</>,
      },
      {
        kop: 'Maten',
        tekst: <>De kasten zijn {breedte} breed en {hoogtes} cm hoog; alle kasten zijn 67,5 cm diep. Bij de kasten van 200 cm kun je een extra hoge bovenkast kiezen: dan wordt de kast 38 cm hoger. Meet de breedte en hoogte van je wasruimte op voordat je kiest; bij elke kast staan de exacte maten.</>,
      },
      {
        kop: 'Met of zonder zijkasten',
        tekst: <>Elke kast is er ook met extra zijkasten, te herkennen aan de + achter de naam. Dat geeft meer opbergruimte en maakt de kast 100 cm breder. Op de zijkasten hoort een aanrechtblad; dat wordt niet meegeleverd.</>,
      },
    );
  }

  // Deze twee blokken gelden voor elke pagina.
  blokken.push(
    {
      kop: 'Wat elke kast heeft',
      tekst: <>Soft-close deuren en lades, een melamine afwerking die tegen vocht kan, antitrilpootjes, een kiepzekering en metalen handgrepen. Je kiest wit of antraciet, met zwarte of zilveren grepen. Op elke kast zit 10 jaar garantie{s.vanaf > 0 ? <> en de prijzen beginnen bij {prijs(s.vanaf)}</> : null}.</>,
    },
    {
      kop: 'Past er geen kast precies?',
      tekst: <>Dan <L href="/samenstellen">stel je zelf een combinatie samen</L>: je zet losse kasten naast elkaar tot het past bij jouw ruimte en ziet meteen de maten en de prijs.</>,
    },
  );

  const links = leesOok(serie);

  return (
    <section className="mt-14 bg-white rounded-3xl p-6 md:p-10">
      <h2 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight">{titel}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6 mt-6">
        {blokken.map(blok => (
          <div key={blok.kop}>
            <h3 className="font-bold text-gray-900 mb-1.5">{blok.kop}</h3>
            <p className="text-gray-900 leading-relaxed">{blok.tekst}</p>
          </div>
        ))}
      </div>
      {links.length > 0 && (
        <div className="mt-8 pt-6 border-t border-gray-100">
          <h3 className="font-bold text-gray-900 mb-2">Lees ook</h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-1.5">
            {links.map(link => (
              <li key={link.href}><L href={link.href}>{link.naam}</L></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
