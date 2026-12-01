import { paginaMeta } from '@/lib/seo';
import { SITE } from '@/lib/site';

export const metadata = paginaMeta({
  titel: 'Algemene voorwaarden',
  omschrijving: 'De algemene voorwaarden van Wasplek: bestellen, betalen, levering, herroepingsrecht en garantie bij de aankoop van een wasmachinekast.',
  pad: '/algemene-voorwaarden',
});

export default function Terms() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">Algemene Voorwaarden</h1>
          <p className="text-xl text-gray-900 leading-relaxed">
            Algemene voorwaarden van Noord Trading B.V., handelend onder de naam Wasplek
          </p>
        </div>

        <div className="prose prose-lg max-w-none space-y-8">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8">
            <h2 className="text-lg font-semibold text-blue-900 mb-3">Inhoudsopgave</h2>
            <ol className="text-sm text-blue-800 space-y-1">
              <li><a href="#artikel-1" className="hover:text-blue-600">1. Artikel 1 - Definities</a></li>
              <li><a href="#artikel-2" className="hover:text-blue-600">2. Artikel 2 - Identiteit van de ondernemer</a></li>
              <li><a href="#artikel-3" className="hover:text-blue-600">3. Artikel 3 - Toepasselijkheid</a></li>
              <li><a href="#artikel-4" className="hover:text-blue-600">4. Artikel 4 - Het aanbod</a></li>
              <li><a href="#artikel-5" className="hover:text-blue-600">5. Artikel 5 - De overeenkomst</a></li>
              <li><a href="#artikel-6" className="hover:text-blue-600">6. Artikel 6 - Herroepingsrecht</a></li>
              <li><a href="#artikel-7" className="hover:text-blue-600">7. Artikel 7 - Kosten in geval van herroeping</a></li>
              <li><a href="#artikel-8" className="hover:text-blue-600">8. Artikel 8 - Uitsluiting herroepingsrecht</a></li>
              <li><a href="#artikel-9" className="hover:text-blue-600">9. Artikel 9 - De prijs</a></li>
              <li><a href="#artikel-10" className="hover:text-blue-600">10. Artikel 10 - Conformiteit en garantie</a></li>
              <li><a href="#artikel-11" className="hover:text-blue-600">11. Artikel 11 - Levering en uitvoering</a></li>
              <li><a href="#artikel-12" className="hover:text-blue-600">12. Artikel 12 - Duurtransacties: duur, opzegging en verlenging</a></li>
              <li><a href="#artikel-13" className="hover:text-blue-600">13. Artikel 13 - Betaling</a></li>
              <li><a href="#artikel-14" className="hover:text-blue-600">14. Artikel 14 - Klachtenregeling</a></li>
              <li><a href="#artikel-15" className="hover:text-blue-600">15. Artikel 15 - Geschillen</a></li>
              <li><a href="#artikel-16" className="hover:text-blue-600">16. Artikel 16 - Aanvullende of afwijkende bepalingen</a></li>
            </ol>
          </div>

          <div id="artikel-1">
            <h2>Artikel 1 - Definities</h2>
          <p>In deze voorwaarden wordt verstaan onder:</p>
          <ul>
            <li><strong>Bedenktijd:</strong> de termijn waarbinnen de consument gebruik kan maken van zijn herroepingsrecht;</li>
            <li><strong>Consument:</strong> de natuurlijke persoon die niet handelt in de uitoefening van beroep of bedrijf en een overeenkomst op afstand aangaat met de ondernemer;</li>
            <li><strong>Dag:</strong> kalenderdag;</li>
            <li><strong>Duurtransactie:</strong> een overeenkomst op afstand met betrekking tot een reeks van producten en/of diensten, waarvan de leverings- en/of afnameverplichting in de tijd is gespreid;</li>
            <li><strong>Duurzame gegevensdrager:</strong> elk middel dat de consument of ondernemer in staat stelt om informatie die aan hem persoonlijk is gericht, op te slaan op een manier die toekomstige raadpleging en ongewijzigde reproductie van de opgeslagen informatie mogelijk maakt;</li>
            <li><strong>Herroepingsrecht:</strong> de mogelijkheid voor de consument om binnen de bedenktijd af te zien van de overeenkomst op afstand;</li>
            <li><strong>Modelformulier:</strong> het modelformulier voor herroeping die de ondernemer ter beschikking stelt die een consument kan invullen wanneer hij gebruik wil maken van zijn herroepingsrecht;</li>
            <li><strong>Ondernemer:</strong> de natuurlijke of rechtspersoon die producten en/of diensten op afstand aan consumenten aanbiedt;</li>
            <li><strong>Overeenkomst op afstand:</strong> een overeenkomst waarbij in het kader van een door de ondernemer georganiseerd systeem voor verkoop op afstand van producten en/of diensten, tot en met het sluiten van de overeenkomst uitsluitend gebruik gemaakt wordt van één of meer technieken voor communicatie op afstand;</li>
            <li><strong>Techniek voor communicatie op afstand:</strong> middel dat kan worden gebruikt voor het sluiten van een overeenkomst, zonder dat consument en ondernemer gelijktijdig in dezelfde ruimte zijn samengekomen;</li>
            <li><strong>Algemene Voorwaarden:</strong> de onderhavige Algemene Voorwaarden van de ondernemer.</li>
          </ul>

          </div>

          <div id="artikel-2">
            <h2>Artikel 2 - Identiteit van de ondernemer</h2>
            <div className="bg-gray-50 rounded-xl p-6">
              <p>
                <strong>Noord Trading B.V.</strong>, handelend onder de naam <strong>Wasplek</strong><br />
                Brandemeer 4a, 8501TV Joure, Nederland<br />
                <strong>KvK:</strong> 96813091<br />
                <strong>BTW:</strong> NL867772979B01<br />
                <strong>T:</strong> 085 060 8618<br />
                <strong>E:</strong> {SITE.email}<br />
                <strong>Website:</strong> {SITE.url.replace('https://', '')}
              </p>
            </div>
          </div>

          <div id="artikel-3">
            <h2>Artikel 3 - Toepasselijkheid</h2>
          <ul>
            <li>Deze algemene voorwaarden zijn van toepassing op elk aanbod van de ondernemer en op elke tot stand gekomen overeenkomst op afstand en bestellingen tussen ondernemer en consument.</li>
            <li>Voordat de overeenkomst op afstand wordt gesloten, wordt de tekst van deze algemene voorwaarden aan de consument beschikbaar gesteld. Indien dit redelijkerwijs niet mogelijk is, zal voordat de overeenkomst op afstand wordt gesloten, worden aangegeven dat de algemene voorwaarden bij de ondernemer in te zien en zij op verzoek van de consument zo spoedig mogelijk kosteloos worden toegezonden.</li>
            <li>Indien de overeenkomst op afstand elektronisch wordt gesloten, kan in afwijking van het vorige lid en voordat de overeenkomst op afstand wordt gesloten, de tekst van deze algemene voorwaarden langs elektronische weg aan de consument ter beschikking worden gesteld op zodanige wijze dat deze door de consument op een eenvoudige manier kan worden opgeslagen op een duurzame gegevensdrager.</li>
            <li>Voor het geval dat naast deze algemene voorwaarden tevens specifieke product- of dienstenvoorwaarden van toepassing zijn, is het tweede en derde lid van overeenkomstige toepassing en kan de consument zich in geval van tegenstrijdige algemene voorwaarden steeds beroepen op de toepasselijke bepaling die voor hem het meest gunstig is.</li>
            <li>Indien één of meerdere bepalingen in deze algemene voorwaarden op enig moment geheel of gedeeltelijk nietig zijn of vernietigd worden, dan blijft de overeenkomst en deze voorwaarden voor het overige in stand en zal de betreffende bepaling in onderling overleg onverwijld vervangen worden door een bepaling dat de strekking van het oorspronkelijke zoveel mogelijk benaderd.</li>
            <li>Situaties die niet in deze algemene voorwaarden zijn geregeld, dienen te worden beoordeeld 'naar de geest' van deze algemene voorwaarden.</li>
            <li>Onduidelijkheden over de uitleg of inhoud van één of meerdere bepalingen van onze voorwaarden, dienen uitgelegd te worden 'naar de geest' van deze algemene voorwaarden.</li>
          </ul>
          </div>

          <div id="artikel-4">
            <h2>Artikel 4 - Het aanbod</h2>
          <ul>
            <li>Indien een aanbod een beperkte geldigheidsduur heeft of onder voorwaarden geschiedt, wordt dit nadrukkelijk in het aanbod vermeld.</li>
            <li>Het aanbod bevat een volledige en nauwkeurige omschrijving van de aangeboden producten, diensten en/of digitale inhoud. De beschrijving is voldoende gedetailleerd om een goede beoordeling van het aanbod door de consument mogelijk te maken.</li>
            <li>De in het aanbod vermelde prijs is inclusief belastingen.</li>
            <li>Het aanbod geldt zolang de voorraad strekt, tenzij anders aangegeven.</li>
            <li>De ondernemer is niet gebonden aan zijn aanbod indien de consument redelijkerwijs kon begrijpen dat het aanbod, dan wel een onderdeel van het aanbod, een kennelijke vergissing of verschrijving bevat.</li>
          </ul>
          </div>

          <div id="artikel-5">
            <h2>Artikel 5 - De overeenkomst</h2>
          <ul>
            <li>De overeenkomst komt, onder voorbehoud van het bepaalde in lid 4, tot stand op het moment van aanvaarding door de consument van het aanbod en het voldoen aan de daarbij gestelde voorwaarden.</li>
            <li>Indien de consument het aanbod elektronisch heeft aanvaard, bevestigt de ondernemer onverwijld langs elektronische weg de ontvangst van de aanvaarding van het aanbod. Zolang de ontvangst van deze aanvaarding niet door de ondernemer is bevestigd, kan de consument de overeenkomst ontbinden.</li>
            <li>Indien de overeenkomst elektronisch tot stand komt, treft de ondernemer passende technische en organisatorische maatregelen ter beveiliging van de elektronische overdracht van data en zorgt hij voor een veilige webomgeving.</li>
            <li>De ondernemer kan zich - binnen wettelijke kaders - op de hoogte stellen of de consument aan zijn betalingsverplichtingen kan voldoen, evenals van al die feiten en factoren die van belang zijn voor een verantwoord aangaan van de overeenkomst op afstand.</li>
          </ul>
          </div>

          <div id="artikel-6">
            <h2>Artikel 6 - Herroepingsrecht</h2>
          <ul>
            <li>Bij de aankoop van producten heeft de consument de mogelijkheid de overeenkomst zonder opgave van redenen te ontbinden gedurende 30 dagen. Deze bedenktijd gaat in op de dag na ontvangst van het product door de consument of een vooraf door de consument aangewezen en aan de ondernemer bekend gemaakte vertegenwoordiger.</li>
            <li>Tijdens de bedenktijd zal de consument zorgvuldig omgaan met het product en de verpakking. Hij zal het product slechts uitpakken of gebruiken in de mate die nodig is om de aard, de kenmerken en de werking van het product vast te stellen. Het uitgangspunt hierbij is dat de consument het product slechts mag hanteren en inspecteren zoals hij dat in een winkel zou mogen doen.</li>
            <li>Indien de consument gebruik maakt van zijn herroepingsrecht, meldt hij dit binnen de herroepingstermijn door middel van het modelformulier voor herroeping of op andere ondubbelzinnige wijze aan de ondernemer.</li>
            <li>Zo spoedig mogelijk, doch uiterlijk binnen 14 dagen vanaf de dag volgend op de in lid 3 bedoelde melding, zendt de consument het product terug, of overhandigt hij dit aan de ondernemer of een gemachtigde vertegenwoordiger van de ondernemer. Dit hoeft niet indien de ondernemer heeft aangeboden het product zelf af te halen.</li>
            <li>De directe kosten voor het terugzenden van het product komen voor rekening van de ondernemer. Indien de consument een bedrag voor retournering heeft betaald, zal de ondernemer dit bedrag zo spoedig mogelijk, doch uiterlijk binnen 14 dagen na herroeping, terugbetalen.</li>
          </ul>
          </div>

          <div id="artikel-7">
            <h2>Artikel 7 - Kosten in geval van herroeping</h2>
          <ul>
            <li>Indien de consument gebruik maakt van zijn herroepingsrecht, komen hooguit de kosten van terugzending voor zijn rekening.</li>
            <li>Indien de consument een bedrag betaald heeft, zal de ondernemer dit bedrag zo spoedig mogelijk, doch uiterlijk binnen 14 dagen na herroeping, terugbetalen. Hierbij is de voorwaarde wel dat het product reeds terugontvangen is door de webwinkelier of sluitend bewijs van complete terugzending overlegd kan worden.</li>
          </ul>
          </div>

          <div id="artikel-8">
            <h2>Artikel 8 - Uitsluiting herroepingsrecht</h2>
          <p>De ondernemer kan de navolgende producten en diensten uitsluiten van het herroepingsrecht, maar alleen als de ondernemer dit duidelijk bij het aanbod, althans tijdig voor het sluiten van de overeenkomst, heeft vermeld:</p>
          <ul>
            <li>Producten of diensten waarvan de prijs gebonden is aan schommelingen op de financiële markt en waar de ondernemer geen invloed op heeft en die zich binnen de herroepingstermijn kunnen voordoen;</li>
            <li>Overeenkomsten die gesloten zijn tijdens een openbare veiling;</li>
            <li>Producten die vermaakt zijn volgens specificaties van de consument of duidelijk persoonlijk van aard zijn;</li>
            <li>Producten die door hun aard niet kunnen worden teruggezonden;</li>
            <li>Producten die om hygiënische redenen niet geschikt zijn om te worden teruggezonden en waarvan de verzegeling na levering is verbroken.</li>
          </ul>
          </div>

          <div id="artikel-9">
            <h2>Artikel 9 - De prijs</h2>
          <ul>
            <li>Gedurende de in het aanbod vermelde geldigheidsduur worden de prijzen van de aangeboden producten en/of diensten niet verhoogd, behoudens prijswijzigingen als gevolg van veranderingen in BTW-tarieven.</li>
            <li>In afwijking van het vorige lid kan de ondernemer producten of diensten waarvan de prijzen gebonden zijn aan schommelingen op de financiële markt en waar de ondernemer geen invloed op heeft, met variabele prijzen aanbieden. Deze gebondenheid aan schommelingen en het feit dat eventueel vermelde prijzen richtprijzen zijn, worden bij het aanbod vermeld.</li>
            <li>Prijsverhogingen binnen 3 maanden na de totstandkoming van de overeenkomst zijn alleen toegestaan indien zij het gevolg zijn van wettelijke regelingen of bepalingen.</li>
            <li>Prijsverhogingen vanaf 3 maanden na de totstandkoming van de overeenkomst zijn alleen toegestaan indien de ondernemer dit bedongen heeft en:</li>
            <li>deze het gevolg zijn van wettelijke regelingen of bepalingen; of</li>
            <li>de consument de bevoegdheid heeft de overeenkomst op te zeggen met ingang van de dag waarop de prijsverhoging ingaat.</li>
            <li>De in het aanbod van producten of diensten genoemde prijzen zijn inclusief BTW.</li>
          </ul>
          </div>

          <div id="artikel-10">
            <h2>Artikel 10 - Conformiteit en garantie</h2>
          <ul>
            <li>De ondernemer staat er voor in dat de producten en/of diensten voldoen aan de overeenkomst, de in het aanbod vermelde specificaties, aan de redelijke eisen van deugdelijkheid en/of bruikbaarheid en de op de datum van de totstandkoming van de overeenkomst bestaande wettelijke bepalingen en/of overheidsvoorschriften.</li>
            <li>Een door de ondernemer, fabrikant of importeur verstrekte garantie doet niets af aan de wettelijke rechten en vorderingen die de consument op grond van de overeenkomst tegenover de ondernemer kan doen gelden.</li>
            <li>Eventuele gebreken of verkeerd geleverde producten dienen binnen 2 maanden na levering schriftelijk bij de ondernemer gemeld te worden. Terugzending van de producten dient te geschieden in de oorspronkelijke verpakking en in nieuwstaat.</li>
            <li>De garantieperiode van de ondernemer komt overeen met de fabrieksgarantie. De ondernemer is echter nimmer verantwoordelijk voor de uiteindelijke geschiktheid van de producten voor iedere individuele toepassing door de consument, noch voor eventuele adviezen ten aanzien van het gebruik of de toepassing van de producten.</li>
            <li>De garantie geldt niet indien:</li>
            <li>De consument de geleverde producten zelf heeft gerepareerd en/of bewerkt of door derden heeft laten repareren en/of bewerkt;</li>
            <li>De geleverde producten zijn blootgesteld aan abnormale omstandigheden of anderszins onzorgvuldig behandeld zijn of in strijd met de aanwijzingen van de ondernemer en/of op de verpakking behandeld zijn;</li>
            <li>De ondeugdelijkheid geheel of gedeeltelijk het gevolg is van voorschriften die de overheid heeft gesteld of zal stellen ten aanzien van de aard of de kwaliteit van de toegepaste materialen.</li>
          </ul>
          </div>

          <div id="artikel-11">
            <h2>Artikel 11 - Levering en uitvoering</h2>
          <ul>
            <li>De ondernemer zal de grootst mogelijke zorgvuldigheid in acht nemen bij het in ontvangst nemen en bij de uitvoering van bestellingen van producten en bij de beoordeling van aanvragen tot verlening van diensten.</li>
            <li>Als plaats van levering geldt het adres dat de consument aan het bedrijf kenbaar heeft gemaakt.</li>
            <li>Met inachtneming van hetgeen hieronder in lid 4 van dit artikel is vermeld, zal het bedrijf geaccepteerde bestellingen met bekwame spoed doch uiterlijk binnen 30 dagen uitvoeren tenzij consument akkoord is gegaan met een langere leveringstermijn. Indien de bezorging vertraging ondervindt, of indien een bestelling niet dan wel slechts gedeeltelijk kan worden uitgevoerd, ontvangt de consument hiervan uiterlijk 30 dagen nadat hij de bestelling geplaatst heeft bericht. De consument heeft in dat geval het recht om de overeenkomst zonder kosten te ontbinden. De consument heeft geen recht op een schadevergoeding.</li>
            <li>Alle levertermijnen zijn indicatief. Aan eventuele genoemde termijnen kan de consument geen rechten ontlenen. Overschrijding van een termijn geeft de consument geen recht op schadevergoeding.</li>
            <li>Het risico van beschadiging en/of vermissing van producten berust bij de ondernemer tot het moment van bezorging aan de consument of een vooraf aangewezen en aan de ondernemer bekend gemaakte vertegenwoordiger, tenzij uitdrukkelijk anders is overeengekomen.</li>
          </ul>
          </div>

          <div id="artikel-12">
            <h2>Artikel 12 - Duurtransacties: duur, opzegging en verlenging</h2>
          <p><strong>Opzegging:</strong></p>
          <ul>
            <li>De consument kan een overeenkomst die voor onbepaalde tijd is aangegaan en die strekt tot de regelmatige aflevering van producten (inclusief elektriciteit) of diensten, te allen tijde opzeggen met inachtneming van daartoe overeengekomen opzeggingsregels en een opzegtermijn van ten hoogste één maand.</li>
            <li>De consument kan een overeenkomst die voor bepaalde tijd is aangegaan en die strekt tot de regelmatige aflevering van producten (inclusief elektriciteit) of diensten, te allen tijde tegen het einde van de bepaalde duur opzeggen met inachtneming van daartoe overeengekomen opzeggingsregels en een opzegtermijn van ten hoogste één maand.</li>
            <li>De consument kan de in de vorige leden genoemde overeenkomsten:</li>
            <li>te allen tijde opzeggen en niet beperkt worden tot opzegging op een bepaald tijdstip of in een bepaalde periode;</li>
            <li>tenminste opzeggen op dezelfde wijze als zij door hem zijn aangegaan;</li>
            <li>altijd opzeggen met dezelfde opzegtermijn als de ondernemer voor zichzelf heeft bedongen.</li>
          </ul>

          <p><strong>Verlenging:</strong></p>
          <ul>
            <li>Een overeenkomst die voor bepaalde tijd is aangegaan en die strekt tot de regelmatige aflevering van producten (inclusief elektriciteit) of diensten, mag niet stilzwijgend worden verlengd of vernieuwd voor een bepaalde duur.</li>
            <li>In afwijking van het vorige lid mag een overeenkomst die voor bepaalde tijd is aangegaan en die strekt tot de regelmatige aflevering van dag-, nieuws- en weekbladen en tijdschriften stilzwijgend worden verlengd voor een bepaalde duur van maximaal drie maanden, als de consument deze verlengde overeenkomst tegen het einde van de verlenging kan opzeggen met een opzegtermijn van ten hoogste een maand.</li>
            <li>Een overeenkomst die voor bepaalde tijd is aangegaan en die strekt tot de regelmatige aflevering van producten of diensten, mag alleen stilzwijgend voor onbepaalde duur worden verlengd als de consument te allen tijde mag opzeggen met een opzegtermijn van ten hoogste één maand en een opzegtermijn van ten hoogste drie maanden in geval de overeenkomst strekt tot het geregeld, maar minder dan eenmaal per maand, afleveren van dag-, nieuws- en weekbladen en tijdschriften.</li>
            <li>Een overeenkomst met beperkte duur tot het geregeld ter kennismaking afleveren van dag-, nieuws- en weekbladen en tijdschriften (proef- of kennismakingsabonnement) wordt niet stilzwijgend voortgezet en eindigt automatisch na afloop van de proef- of kennismakingsperiode.</li>
          </ul>

          <p><strong>Duur:</strong></p>
          <ul>
            <li>Als een overeenkomst een duur van meer dan een jaar heeft, mag de consument na een jaar de overeenkomst te allen tijde met een opzegtermijn van ten hoogste een maand opzeggen, tenzij de redelijkheid en billijkheid zich tegen opzegging vóór het einde van de overeengekomen duur verzetten.</li>
          </ul>
          </div>

          <div id="artikel-13">
            <h2>Artikel 13 - Betaling</h2>
          <ul>
            <li>Voor zover niet anders is overeengekomen, dienen de door de consument verschuldigde bedragen te worden voldaan binnen 7 werkdagen na het ingaan van de bedenktermijn als bedoeld in artikel 6 lid 1. In geval van een overeenkomst tot het verlenen van een dienst, vangt deze termijn aan nadat de consument de bevestiging van de overeenkomst heeft ontvangen.</li>
            <li>De consument heeft de plicht om onjuistheden in verstrekte of vermelde betaalgegevens onverwijld aan de ondernemer te melden.</li>
            <li>In geval van wanbetaling van de consument heeft de ondernemer behoudens wettelijke beperkingen, het recht om de vooraf aan de consument kenbaar gemaakte redelijke kosten in rekening te brengen.</li>
          </ul>
          </div>

          <div id="artikel-14">
            <h2>Artikel 14 - Klachtenregeling</h2>
          <ul>
            <li>De ondernemer beschikt over een voldoende bekend gemaakte klachtenprocedure en behandelt de klacht overeenkomstig deze klachtenprocedure.</li>
            <li>Klachten over de uitvoering van de overeenkomst moeten binnen 2 maanden volledig en duidelijk omschreven worden ingediend bij de ondernemer, nadat de consument de gebreken heeft geconstateerd.</li>
            <li>Bij de ondernemer ingediende klachten worden binnen een termijn van 14 dagen gerekend vanaf de datum van ontvangst beantwoord. Als een klacht een voorzienbaar langere verwerkingstijd vraagt, wordt door de ondernemer binnen de termijn van 14 dagen geantwoord met een bericht van ontvangst en een indicatie wanneer de consument een meer uitvoerig antwoord kan verwachten.</li>
            <li>Indien de klacht niet in onderling overleg kan worden opgelost ontstaat een geschil dat vatbaar is voor de geschillenregeling.</li>
            <li>Een klacht schort de verplichtingen van de ondernemer niet op, tenzij de ondernemer schriftelijk anders aangeeft.</li>
            <li>Indien een klacht gegrond wordt bevonden door de ondernemer, zal de ondernemer naar haar keuze of de geleverde producten kosteloos vervangen of repareren.</li>
            <li>Bij klachten dient een consument zich allereerst te wenden tot de ondernemer. Indien de webwinkel is aangesloten bij Stichting WebwinkelKeur en bij klachten die niet in onderling overleg opgelost kunnen worden dient de consument zich te wenden tot Stichting WebwinkelKeur (www.webwinkelkeur.nl), deze zal gratis bemiddelen.</li>
          </ul>
          </div>

          <div id="artikel-15">
            <h2>Artikel 15 - Geschillen</h2>
          <ul>
            <li>Op overeenkomsten tussen de ondernemer en de consument waarop deze algemene voorwaarden betrekking hebben, is uitsluitend Nederlands recht van toepassing. Ook indien de consument woonachtig is in het buitenland.</li>
            <li>Het Weens Koopverdrag is niet van toepassing.</li>
          </ul>
          </div>

          <div id="artikel-16">
            <h2>Artikel 16 - Aanvullende of afwijkende bepalingen</h2>
          <p>
            Aanvullende dan wel van deze algemene voorwaarden afwijkende bepalingen mogen niet ten nadele van de consument zijn en dienen schriftelijk te worden vastgelegd dan wel op zodanige wijze dat deze door de consument op een toegankelijke manier kunnen worden opgeslagen op een duurzame gegevensdrager.
          </p>
          </div>

          <div className="bg-gray-50 rounded-xl p-6 my-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Regels omtrent Garantie</h2>
            <p className="text-gray-900 mb-4">
              Op onze producten geldt de volgende garantie:
            </p>
            <ul className="text-gray-900 space-y-2">
              <li>• Wasmachinekasten: 10 jaar garantie</li>
            </ul>
            <p className="text-gray-900 mt-4">
              Wanneer u de producten opvoert, modificeert of valschade heeft, dan vervalt de garantie per direct. 
              Indien u schade aan het product heeft en het is niet zelf veroorzaakte schade, dan repareren wij 
              uw product gratis binnen de garantieperiode.
            </p>
          </div>

          <div className="bg-gray-50 rounded-xl p-6 my-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Retourneren</h2>
            <p className="text-gray-900 mb-4">
              U heeft 30 dagen tijd om uw bestelling onbeschadigd en compleet te retourneren. 
              Indien alle artikelen goed zijn teruggebracht, ontvangt u het aankoopbedrag terug binnen 1 week.
            </p>
            <p className="text-gray-900 mb-4">
              <strong>Betaalmethoden en bijbehorende kosten:</strong> Wanneer u kiest voor een betaalmethode 
              zoals Klarna of andere betaalmethoden waar kosten voor gerekend worden, zullen wij deze kosten 
              aan u doorrekenen in het geval van een retournering.
            </p>
            <p className="text-gray-900">
              U bent als klant zelf verantwoordelijk voor het terugbrengen van de producten. 
              Wij kunnen ze eventueel komen ophalen - dit wordt gratis aangeboden door Wasplek.
            </p>
          </div>

          <p className="text-sm text-gray-900 mt-8">
            © Noord Trading B.V. h/o Wasplek | Alle rechten voorbehouden<br />
            Laatst bijgewerkt: Maart 2026
          </p>
        </div>
      </div>
    </div>
  );
}
