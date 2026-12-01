import PrivacyClient from './PrivacyClient';
import { paginaMeta } from '@/lib/seo';
import { getTranslationsFor, isLocale } from '@/lib/i18n-server';

// De taal komt uit de route (het domein bepaalt nl of sv, zie next.config.js).
type LocaleParams = { params: Promise<{ locale: string }> };
const localeOf = async ({ params }: LocaleParams) => {
  const { locale } = await params;
  return isLocale(locale) ? locale : 'nl';
};

export const metadata = paginaMeta({
  titel: 'Privacybeleid',
  omschrijving: 'Hoe Wasplek omgaat met je persoonsgegevens: welke gegevens we verwerken, waarvoor, hoe lang we ze bewaren en welke rechten je hebt.',
  pad: '/privacy',
});

export default async function PrivacyPage(props: LocaleParams) {
  const locale = await localeOf(props);
  const translations = getTranslationsFor(locale);
  
  return <PrivacyClient translations={translations} locale={locale} />;
}
