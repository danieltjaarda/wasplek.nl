import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import KastKaart from '@/components/KastKaart';
import JsonLd from '@/components/JsonLd';
import { Artikeltekst, Bron, Kader, Kop, Lijst, P, Samenvatting, Tabel, Tussenkop } from '@/components/advies/Tekst';
import { kruimelSchema, lijstSchema, paginaMeta, vragenSchema } from '@/lib/seo';
import { getStorefrontProducts } from '@/lib/storefrontData';
import { isKast, prijs } from '@/lib/kast';
import { cmTekst as cm, kastCijfers, korteNaam } from '@/lib/kastPagina';

// ============================================================
// Wasmachine verhoger: losse verhoger of een kast?
// ------------------------------------------------------------
// Landingspagina voor het zoekwoord "wasmachine verhoger" (met de varianten
// "wasmachine verhoging", "wasmachine onderstel" en "wasmachine en droger
// verhoging"). Wasplek verkoopt geen losse verhogers. De pagina zegt dat
// eerlijk, legt uit wat een verhoger is en wanneer die genoeg is, en laat
// daarna de kasten zien die een machine op werkhoogte zetten.
//
// De feiten over verhogers (hoogtes, prijzen, waarschuwingen) komen uit
// handleidingen van Bosch en Miele en van de sites van IKEA, Praxis,
// MediaMarkt en Coolblue, nagelezen op 1 december 2026.
// ============================================================

export const revalidate = 60;

const PAD = '/wasmachine-verhoger';

export const metadata = paginaMeta({
  titel: 'Wasmachine verhoger: losse verhoger of kast?',
  omschrijving: 'Een wasmachine verhoger zet je machine 30 tot 45 cm hoger. Wat het kost, waar je op let en wanneer een wasmachinekast op werkhoogte beter past.',
  pad: PAD,
  afbeelding: { url: '/kasten/kast-enkel.jpg', width: 1600, height: 1289, alt: 'Witte wasmachinekast met één wasmachine op werkhoogte' },
});

export default async function WasmachineVerhogerPagina() {
  const kasten = (await getStorefrontProducts()).filter(isKast).filter(product => !product.kast.plus);
  const enkel = kasten.filter(product => product.kast.serie === 'Enkel');
  const dubbel = kasten.filter(product => product.kast.serie === 'Dubbel');
  const e = kastCijfers(enkel);
  const d = kastCijfers(dubbel);

  const vragen = [
    {
      vraag: 'Hoe hoog is een wasmachine verhoger?',
      antwoord: 'De meeste verhogers zijn 30 tot 45 cm hoog. Er zijn ook lage, verstelbare onderstellen van ongeveer 10 cm.',
    },
    {
      vraag: 'Kan elke wasmachine op een verhoger?',
      antwoord: 'Er zijn universele verhogers en verhogers van het merk van je machine. Kijk in de handleiding van je wasmachine wat de fabrikant toestaat en hoe je de machine op de verhoger vastzet.',
    },
    {
      vraag: 'Mag een droger op een wasmachine die op een verhoger staat?',
      antwoord: 'Nee. Bosch waarschuwt in de handleiding dat een toren van wasmachine en droger op een verhoging kan kantelen, en IKEA schrijft bij zijn onderstel dat je er geen apparaten op elkaar mag stapelen.',
    },
    {
      vraag: 'Verkoopt Wasplek losse wasmachine verhogers?',
      antwoord: `Nee. Wij verkopen kasten waarin de machine op werkhoogte staat. De smalste is ${cm(e.smalste)} cm breed en kost ${prijs(e.vanaf)}.`,
    },
  ];

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#f6f7f5' }}>
      <JsonLd
        data={[
          kruimelSchema([{ naam: 'Wasmachinekasten', pad: '/wasmachinekasten' }, { naam: 'Wasmachine verhoger', pad: PAD }]),
          lijstSchema('Kasten die je wasmachine op werkhoogte zetten', enkel.map(product => ({ naam: `Wasmachinekast ${korteNaam(product.kast)}`, pad: `/products/${product.handle}` }))),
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
            <li className="min-w-0"><span className="block truncate text-gray-900 font-semibold">Wasmachine verhoger</span></li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_22rem] gap-6 lg:gap-10 items-start">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 leading-tight">
              Wasmachine verhoger: losse verhoger of een <span className="playfair-italic">kast</span>?
            </h1>
            <p className="text-lg text-gray-900 leading-relaxed mt-4 max-w-2xl">
              Een wasmachine verhoger zet je wasmachine hoger, zodat je minder hoeft te bukken bij het in- en uitladen. Dat kan met een losse verhoger van 30 tot 45 cm, of met een kast waarin de machine op werkhoogte staat. Wij verkopen zelf geen losse verhogers; hier lees je wanneer een verhoger genoeg is en wanneer een kast beter past.
            </p>
          </div>
          <div className="foto-laadt relative aspect-[4/3] rounded-3xl overflow-hidden max-lg:hidden">
            <Image src="/kasten/kast-enkel.jpg" alt="Wasmachinekast met één wasmachine op werkhoogte" fill priority sizes="352px" className="object-cover" />
          </div>
        </div>

        <Artikeltekst className="mt-8 bg-white rounded-3xl p-6 md:p-10 lg:grid lg:grid-cols-[minmax(0,48rem)_minmax(0,1fr)] lg:gap-10">
          <Samenvatting
            className="lg:order-2 max-lg:mb-8"
            punten={[
              'Een losse verhoger zet de machine 30 tot 45 cm hoger en kost € 35 tot € 350.',
              'In een kast staat de machine op werkhoogte, met een uittrekbare plank voor de wasmand en opbergruimte.',
              `Wij verkopen geen losse verhogers, wel kasten: vanaf ${prijs(e.vanaf)}.`,
            ]}
          >
            <a href="#kasten" className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white! no-underline! hover:opacity-90 transition-opacity" style={{ backgroundColor: '#292f3e' }}>
              Bekijk de kasten <ArrowRight className="w-4 h-4" />
            </a>
          </Samenvatting>
          <div className="lg:order-1">
            <Kop>Wat is een wasmachine verhoger?</Kop>
            <P>
              Een wasmachine verhoger is een onderstel dat je onder de wasmachine of droger zet. Het wordt ook sokkel, onderstel of verhoging genoemd. De deur van de machine komt hoger te zitten, en in veel verhogers zit een lade voor wasmiddel of een wasmand.
            </P>

            <Kop>Hoe hoog is een wasmachine verhoging?</Kop>
            <P>
              De meeste verhogers zijn 30 tot 45 cm hoog. Een wasmachine is zelf 85 cm hoog, dus de bovenkant komt dan op 115 tot 130 cm. Daarnaast zijn er lage, verstelbare onderstellen van ongeveer 10 cm; die tillen de machine alleen een stukje van de vloer.
            </P>
            <P>
              Een losse verhoger kost ongeveer € 35 tot € 350 (prijzen van december 2026). De goedkoopste zijn lage, verstelbare onderstellen; de duurste zijn de sokkels van de fabrikant van je machine.
            </P>

            <Kop>Wasmachine onderstel: waar let je op?</Kop>
            <Lijst
              punten={[
                <><strong>Het draagvermogen.</strong> Dat verschilt per onderstel: we zagen opgaven van 100 tot 300 kg. De twee wasmachines waarvan we de handleiding nakeken wegen 83 en ongeveer 90 kilo.</>,
                <><strong>Past hij bij je machine?</strong> Er zijn universele verhogers en sokkels van het merk van de machine. Miele schrijft in de handleiding dat je erop moet letten dat de sokkel bij de wasmachine past.</>,
                <><strong>Zet de machine vast.</strong> Bosch waarschuwt dat een machine op een sokkel kan kantelen, en schrijft voor dat je de voeten vastzet met de bevestigingen van de fabrikant.</>,
                <><strong>Niet stapelen.</strong> Zet geen droger op een wasmachine die op een verhoger staat.</>,
              ]}
            />
            <Bron>
              Bronnen: handleidingen van Bosch en Miele; hoogtes en prijzen uit het aanbod van IKEA, Praxis, MediaMarkt en Coolblue, bekeken op 1 december 2026.
            </Bron>

            <Kop>Losse verhoger of wasmachinekast?</Kop>
            <Tabel
              koppen={['', 'Losse verhoger', 'Wasmachinekast']}
              rijen={[
                ['Hoogte', '30 tot 45 cm hoger', 'Machine op werkhoogte'],
                ['Opbergruimte', 'Vaak één lade', 'Uittrekbare plank voor de wasmand en opbergruimte eronder; per model ook kasten ernaast of erboven'],
                ['Vastzetten', 'De machine op de verhoger, zoals de fabrikant voorschrijft', 'De kast aan de muur; een kiepzekering houdt de machine op zijn plek'],
                ['Draagvermogen', 'Verschilt per product', e.draagt],
                ['Breedte', 'ongeveer 60 cm', `vanaf ${cm(e.smalste)} cm`],
                ['Prijs', '€ 35 tot € 350', `vanaf ${prijs(e.vanaf)}`],
              ]}
            />
            <Tussenkop>Wanneer is een losse verhoger genoeg?</Tussenkop>
            <Lijst
              punten={[
                'Je wilt vooral dat de machine een stuk hoger staat.',
                'Je hebt geen extra opbergruimte nodig, of één lade is genoeg.',
                'Je wilt zo weinig mogelijk uitgeven.',
              ]}
            />
            <Tussenkop>Wanneer past een kast beter?</Tussenkop>
            <Lijst
              punten={[
                'Je wilt de machine op werkhoogte, hoger dan een verhoger hem zet.',
                'Je wilt de wasmand op een uittrekbare plank kunnen zetten.',
                'Je wilt wasmiddel en schoonmaakspullen achter een deur of in een lade.',
                'Je wilt dat de machine in een kast staat die aan de muur vastzit.',
              ]}
            />
            <Kader titel="Eerlijk over de prijs">
              <P>
                Een kast kost meer dan een losse verhoger. Zoek je alleen een verhoging, dan is een verhoger de goedkoopste oplossing. Een kast is de moeite waard als je er ook de opbergruimte en het werkvlak van gebruikt.
              </P>
            </Kader>

            <Kop>Wasmachine en droger verhoging</Kop>
            <P>
              Voor een wasmachine en een droger naast elkaar heb je twee verhogers nodig, of één brede dubbele verhoger. In een <Link href="/wasmachinekasten/dubbel">dubbele wasmachinekast</Link> staan beide machines op werkhoogte in één meubel. Die kasten zijn {cm(d.smalste)} tot {cm(d.breedste)} cm breed, dragen {d.draagt} en zijn er vanaf {prijs(d.vanaf)}. Alle opstellingen voor twee machines staan bij <Link href="/wasmachine-droger-kast">kast voor wasmachine en droger</Link>.
            </P>
          </div>
        </Artikeltekst>

        {/* De kasten voor één machine */}
        <section id="kasten" className="mt-14 scroll-mt-28">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Kasten die je wasmachine op werkhoogte zetten</h2>
          <p className="text-gray-900 mt-1 mb-5 max-w-2xl">
            {e.aantal} kasten voor één wasmachine of droger. De smalste is {cm(e.smalste)} cm breed; de andere hebben meer opbergruimte onder of naast de machine.
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
            {enkel.map(product => <KastKaart key={product.id} product={product} />)}
          </div>
          <Link href="/wasmachinekasten/enkel" className="inline-flex items-center gap-1.5 font-semibold text-gray-900 mt-5 hover:opacity-70 transition-opacity">
            Alle kasten voor één machine, ook met extra zijkasten <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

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
