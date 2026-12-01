import SamenstellerClient from './SamenstellerClient';
import SamenstelUitleg from './SamenstelUitleg';
import JsonLd from '@/components/JsonLd';
import { kruimelSchema } from '@/lib/seo';
import { paginaMeta } from '@/lib/seo';

// De onderdelen en prijzen komen uit src/data/kast-modules.json en zitten in de
// pagina zelf: de pagina kan dus vooraf worden klaargezet.
export const metadata = paginaMeta({
  titel: 'Zelf je wasmachinekast samenstellen',
  omschrijving: 'Stel je eigen wasmachinekast samen: zet kasten naast elkaar, kies bovenkasten, kleur en greep, en zie meteen de maten en de prijs.',
  pad: '/samenstellen',
  afbeelding: { url: '/kasten/slide-licht.jpg', width: 1600, height: 1289, alt: 'Wasmachinekast met wasmachine en droger' },
});

export default function SamenstellenPage() {
  return (
    <>
      <JsonLd data={kruimelSchema([{ naam: 'Zelf samenstellen', pad: '/samenstellen' }])} />
      <SamenstellerClient />
      <SamenstelUitleg />
    </>
  );
}
