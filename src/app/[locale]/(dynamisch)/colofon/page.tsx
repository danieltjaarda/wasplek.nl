import { paginaMeta } from '@/lib/seo';
import { SITE } from '@/lib/site';

export const metadata = paginaMeta({
  titel: 'Colofon',
  omschrijving: 'Colofon van Wasplek: bedrijfsgegevens, KvK- en btw-nummer, contactgegevens en informatie over deze website.',
  pad: '/colofon',
});

export default function Colofon() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">Colofon</h1>
          <p className="text-xl text-gray-900 leading-relaxed">
            Informatie over Wasplek en deze website
          </p>
        </div>

        <div className="prose prose-lg max-w-none">
          <h2>Bedrijfsgegevens</h2>
          <div className="bg-gray-50 rounded-xl p-6">
            <p><strong>Bedrijfsnaam:</strong> Noord Trading B.V., handelend onder de naam Wasplek</p>
            <p><strong>Adres:</strong> Brandemeer 4a, 8501TV Joure, Nederland</p>
            <p><strong>Telefoon:</strong> 085 060 8618</p>
            <p><strong>E-mail:</strong> {SITE.email}</p>
            <p><strong>Website:</strong> {SITE.url.replace('https://', '')}</p>
            <p><strong>KvK-nummer:</strong> 96813091</p>
            <p><strong>BTW-nummer:</strong> NL867772979B01</p>
          </div>

          <h2>Website Informatie</h2>
          <p>
            Deze website is eigendom van Noord Trading B.V. (handelend onder de naam Wasplek) en wordt gebruikt voor de verkoop van 
            wasmachinekasten.
          </p>

          <h2>Intellectueel Eigendom</h2>
          <p>
            Alle content op deze website, inclusief teksten, afbeeldingen, logo&apos;s en design, 
            is eigendom van Wasplek en beschermd door auteursrecht. Gebruik zonder toestemming 
            is niet toegestaan.
          </p>

          <h2>Disclaimer</h2>
          <p>
            Wasplek streeft ernaar de informatie op deze website accuraat en up-to-date te houden. 
            Er kunnen echter geen rechten worden ontleend aan eventuele onjuistheden of verouderde informatie.
          </p>

          <h2>Cookies</h2>
          <p>
            Deze website maakt gebruik van cookies om de gebruikerservaring te verbeteren en 
            website statistieken bij te houden. Meer informatie hierover vind je in ons{' '}
            <a href="/privacy" className="text-blue-600 hover:text-blue-800">privacybeleid</a>.
          </p>

          <h2>Klachten</h2>
          <p>
            Voor klachten over onze producten of diensten kun je contact opnemen via{' '}
            <a href={`mailto:${SITE.email}`} className="text-blue-600 hover:text-blue-800">{SITE.email}</a>{' '}
            of telefonisch via 085 060 8618.
          </p>

          <p className="text-sm text-gray-900 mt-8">
            Laatst bijgewerkt: Maart 2026
          </p>
        </div>
      </div>
    </div>
  );
}



