import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import KastKaart from '@/components/KastKaart';
import JsonLd from '@/components/JsonLd';
import { Artikeltekst, Kop, P, Samenvatting, Tabel, Tussenkop } from '@/components/advies/Tekst';
import { kruimelSchema, lijstSchema, paginaMeta, vragenSchema } from '@/lib/seo';
import { getStorefrontProducts } from '@/lib/storefrontData';
import { isKast, prijs } from '@/lib/kast';
import { cmTekst as cm, kastCijfers, korteNaam } from '@/lib/kastPagina';
import { ALLE_MODULES } from '@/lib/samensteller';
import { artikelVan } from '@/content/advies';

// ============================================================
// Kast voor wasmachine en droger
// ------------------------------------------------------------
// Landingspagina voor wie een kast zoekt voor twee machines en nog niet weet
// of ze naast elkaar of op elkaar komen. Zoekwoord: "wasmachine droger kast"
// (met de varianten "kast voor wasmachine en droger" en "ombouw wasmachine
// droger"). De pagina toont de Dubbel- en de Stapel-kasten samen en helpt
// kiezen; de seriepagina's zelf gaan elk over één opstelling.
// De maten en prijzen in de tekst komen uit de kasten zelf.
// ============================================================

export const revalidate = 60;

const PAD = '/wasmachine-droger-kast';

export const metadata = paginaMeta({
  titel: 'Wasmachine droger kast: naast elkaar of op elkaar',
  omschrijving: 'Een kast voor wasmachine en droger: naast elkaar op werkhoogte of op elkaar in een stapelkast. Vergelijk de opstellingen, de maten en de prijzen.',
  pad: PAD,
  afbeelding: { url: '/kasten/kast-dubbel.jpg', width: 1600, height: 1289, alt: 'Witte kast met wasmachine en droger naast elkaar' },
});

export default async function WasmachineDrogerKastPagina() {
  const kasten = (await getStorefrontProducts()).filter(isKast).filter(product => !product.kast.plus);
  const dubbel = kasten.filter(product => product.kast.serie === 'Dubbel');
  const stapel = kasten.filter(product => product.kast.serie === 'Stapel');
  const d = kastCijfers(dubbel);
  const s = kastCijfers(stapel);
  // De stapelkast is in de samensteller ook los te kiezen, zonder kast ernaast.
  const losseStapelkast = ALLE_MODULES.find(module => module.code === 'WDLT');

  const vragen = [
    {
      vraag: 'Wat is beter: wasmachine en droger naast elkaar of op elkaar?',
      antwoord: `Naast elkaar staan beide machines op werkhoogte en hoef je bij geen van beide te bukken; daar heb je minstens ${cm(d.smalste)} cm muurbreedte voor nodig. Op elkaar spaart breedte: de droger staat boven de wasmachine. Kies naast elkaar als je de ruimte hebt, en op elkaar als de wasruimte smal is.`,
    },
    {
      vraag: 'Heb ik een stapelkit nodig in een stapelkast?',
      antwoord: 'Nee. In de stapelkast staat de droger in een eigen vak boven de wasmachine; het frame van de kast draagt de droger. Een stapelkit is alleen nodig als je de droger los op de wasmachine zet.',
    },
    {
      vraag: 'Hoeveel gewicht kan een kast voor wasmachine en droger dragen?',
      antwoord: `De kasten waarin de machines naast elkaar staan dragen ${d.draagt}. De stapelkasten dragen ${s.draagt}. Kijk in de handleiding van je machines wat ze wegen.`,
    },
    {
      vraag: 'Is er ruimte voor de slangen en de afvoer?',
      antwoord: 'Ja, achter de machines is standaard 8 cm ruimte voor de aan- en afvoer.',
    },
  ];

  const stapelkit = artikelVan('stapelkit-wasmachine-droger');
  const afmetingen = artikelVan('afmetingen-wasmachine');
  const groep = artikelVan('wasmachine-en-droger-op-1-groep');

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      <JsonLd
        data={[
          kruimelSchema([{ naam: 'Wasmachinekasten', pad: '/wasmachinekasten' }, { naam: 'Kast voor wasmachine en droger', pad: PAD }]),
          lijstSchema('Kasten voor wasmachine en droger', [...dubbel, ...stapel].map(product => ({ naam: `Wasmachinekast ${korteNaam(product.kast)}`, pad: `/products/${product.handle}` }))),
          vragenSchema(vragen),
        ]}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20">
        <nav className="flex mb-5" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm min-w-0">
            <li><Link href="/" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Home</Link></li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li><Link href="/wasmachinekasten" className="text-gray-900 hover:text-gray-900 transition-colors font-medium">Wasmachinekasten</Link></li>
            <li><ChevronRight className="w-4 h-4 text-gray-900" /></li>
            <li className="min-w-0"><span className="block truncate text-gray-900 font-semibold">Wasmachine en droger</span></li>
          </ol>
        </nav>

        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
          Kast voor <span className="playfair-italic">wasmachine en droger</span>
        </h1>
        <p className="text-gray-900 mt-2 max-w-2xl">
          Een wasmachine droger kast zet beide machines in één meubel: naast elkaar op werkhoogte, of op elkaar als je weinig ruimte hebt. Hieronder zie je beide opstellingen, met de maten en de prijzen.
        </p>

        {/* De keuze: twee opstellingen naast elkaar */}
        <section className="mt-8">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Naast elkaar of op elkaar?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-5">
            {[
              {
                href: '#naast-elkaar',
                foto: '/kasten/kast-dubbel.jpg',
                alt: 'Kast met wasmachine en droger naast elkaar',
                kop: 'Naast elkaar',
                tekst: 'Beide machines op werkhoogte, met een uittrekbare plank voor de wasmand eronder.',
                punten: [`${cm(d.smalste)} tot ${cm(d.breedste)} cm breed`, `Draagt ${d.draagt}`, `Vanaf ${prijs(d.vanaf)}`],
              },
              {
                href: '#op-elkaar',
                foto: '/kasten/kast-stapel.jpg',
                alt: 'Stapelkast met de droger boven de wasmachine',
                kop: 'Op elkaar',
                tekst: 'De droger in een eigen vak boven de wasmachine. Past in een smalle wasruimte.',
                punten: [`${cm(s.smalste)} tot ${cm(s.breedste)} cm breed`, `Draagt ${s.draagt}`, `Vanaf ${prijs(s.vanaf)}`],
              },
            ].map(keuze => (
              <a key={keuze.kop} href={keuze.href} className="group flex gap-4 bg-white rounded-3xl p-3 sm:p-4">
                <div className="foto-laadt relative w-28 sm:w-40 flex-shrink-0 aspect-square rounded-2xl overflow-hidden">
                  <Image src={keuze.foto} alt={keuze.alt} fill sizes="160px" className="object-cover" />
                </div>
                <div className="py-1 min-w-0">
                  <h3 className="text-xl font-bold text-gray-900 group-hover:opacity-70 transition-opacity">{keuze.kop}</h3>
                  <p className="text-sm text-gray-900 leading-relaxed mt-1">{keuze.tekst}</p>
                  <ul className="text-sm text-gray-900 font-medium mt-2 space-y-0.5">
                    {keuze.punten.map(punt => <li key={punt}>{punt}</li>)}
                  </ul>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Naast elkaar */}
        <section id="naast-elkaar" className="mt-14 scroll-mt-28">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Wasmachine en droger naast elkaar</h2>
          <p className="text-gray-900 mt-1 mb-5 max-w-2xl">
            {d.aantal} kasten waarin beide machines op werkhoogte staan. Het verschil zit in de opbergruimte: alleen onderin, ook boven de machines, of met een kast ernaast.
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
            {dubbel.map(product => <KastKaart key={product.id} product={product} />)}
          </div>
          <Link href="/wasmachinekasten/dubbel" className="inline-flex items-center gap-1.5 font-semibold text-gray-900 mt-5 hover:opacity-70 transition-opacity">
            Alle dubbele wasmachinekasten, ook met extra zijkasten <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* Op elkaar */}
        <section id="op-elkaar" className="mt-14 scroll-mt-28">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Wasmachine en droger op elkaar</h2>
          <p className="text-gray-900 mt-1 mb-5 max-w-2xl">
            {s.aantal} stapelkasten waarin de droger boven de wasmachine staat. Het frame draagt de droger, dus een stapelkit heb je niet nodig.
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
            {stapel.map(product => <KastKaart key={product.id} product={product} />)}
          </div>
          <Link href="/wasmachinekasten/stapel" className="inline-flex items-center gap-1.5 font-semibold text-gray-900 mt-5 hover:opacity-70 transition-opacity">
            Alle kasten voor wasmachine en droger op elkaar <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* Uitleg */}
        <Artikeltekst className="mt-14 bg-white rounded-3xl p-6 md:p-10 lg:grid lg:grid-cols-[minmax(0,48rem)_minmax(0,1fr)] lg:gap-10">
          <Samenvatting
            className="lg:order-2 max-lg:mb-8"
            punten={[
              `Naast elkaar: beide machines op werkhoogte, vanaf ${cm(d.smalste)} cm breed.`,
              `Op elkaar: de droger boven de wasmachine, vanaf ${cm(s.smalste)} cm breed${losseStapelkast ? ` (los ${losseStapelkast.breedte} cm)` : ''}.`,
              `Draagvermogen: ${d.draagt} naast elkaar, ${s.draagt} op elkaar.`,
              'Alle kasten zijn 67,5 cm diep, met 8 cm ruimte achter de machines.',
            ]}
          >
            <Link href="/samenstellen" className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white! no-underline! hover:opacity-90 transition-opacity" style={{ backgroundColor: '#292f3e' }}>
              Zelf samenstellen <ArrowRight className="w-4 h-4" />
            </Link>
          </Samenvatting>
          <div className="lg:order-1">
            <Kop>De twee opstellingen vergeleken</Kop>
            <Tabel
              koppen={['', 'Naast elkaar', 'Op elkaar']}
              rijen={[
                ['Breedte', `${cm(d.smalste)} tot ${cm(d.breedste)} cm`, `${cm(s.smalste)} tot ${cm(s.breedste)} cm`],
                ['Hoogte', `${d.hoogtes.map(cm).join(' of ')} cm`, `${s.hoogtes.map(cm).join(' of ')} cm`],
                ['Diepte', '67,5 cm', '67,5 cm'],
                ['Machines', 'Allebei op werkhoogte', 'Wasmachine onder, droger boven'],
                ['Draagvermogen', d.draagt, s.draagt],
                ['Prijs', `vanaf ${prijs(d.vanaf)}`, `vanaf ${prijs(s.vanaf)}`],
              ]}
            />
            <P>
              Heb je minder dan {cm(s.smalste)} cm breedte? De vaste stapelkasten hebben een kast naast de machines.{' '}
              {losseStapelkast && <>In de <Link href="/samenstellen">samensteller</Link> kies je de stapelkast ook los: {losseStapelkast.breedte} cm breed en {losseStapelkast.hoogte} cm hoog. </>}
              Heb je juist meer ruimte, dan is elke kast er ook met extra zijkasten, die de kast 100 cm breder maken.
            </P>

            <Kop>Ombouw voor wasmachine en droger: waar let je op?</Kop>
            <Tussenkop>Meet de ruimte op</Tussenkop>
            <P>
              Meet de breedte, de hoogte en de diepte van de plek, en let op plinten, leidingen en een schuin dak. De kasten zijn 67,5 cm diep. Bij elke kast staan de exacte maten{afmetingen ? <>; wat een machine zelf meet lees je in <Link href={`/advies/${afmetingen.slug}`}>afmetingen wasmachine</Link></> : null}.
            </P>
            <Tussenkop>Het gewicht van twee machines</Tussenkop>
            <P>
              Een wasmachine en een droger wegen samen al snel meer dan honderd kilo, en een wasmachine beweegt tijdens het centrifugeren. Zet ze daarom alleen in een kast die daarvoor gemaakt is. De kasten voor machines naast elkaar dragen {d.draagt}, de stapelkasten {s.draagt}. Ze hebben antitrilpootjes en een kiepzekering, en je maakt de kast vast aan de muur.
            </P>
            <Tussenkop>Wasmachine onder, droger boven</Tussenkop>
            <P>
              Staan de machines op elkaar, dan hoort de wasmachine onderop: die is het zwaarst en trilt het meest.{stapelkit ? <> Zet je de machines zonder kast op elkaar, dan heb je een tussenstuk nodig; daarover lees je in <Link href={`/advies/${stapelkit.slug}`}>stapelkit voor wasmachine en droger</Link>.</> : null}
            </P>
            <Tussenkop>Aansluitingen</Tussenkop>
            <P>
              Achter de machines is standaard 8 cm ruimte voor de slangen en de afvoer. Zorg dat de kraan en het stopcontact bereikbaar blijven.{groep ? <> Of twee machines op één stopcontactgroep kunnen, lees je in <Link href={`/advies/${groep.slug}`}>wasmachine en droger op 1 groep</Link>.</> : null}
            </P>
          </div>
        </Artikeltekst>

        {/* Vragen */}
        <section className="mt-12 max-w-3xl">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">Veelgestelde vragen</h2>
          <div className="space-y-3">
            {vragen.map(({ vraag, antwoord }) => (
              <div key={vraag} className="bg-white rounded-2xl p-5 md:p-6">
                <h3 className="font-bold text-gray-900 mb-1.5">{vraag}</h3>
                <p className="text-gray-900 leading-relaxed">{antwoord}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
