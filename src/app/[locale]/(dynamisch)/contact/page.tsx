import ContactClient from './ContactClient';
import { paginaMeta } from '@/lib/seo';
import { getTranslationsFor, isLocale } from '@/lib/i18n-server';

// De taal komt uit de route (het domein bepaalt nl of sv, zie next.config.js).
type LocaleParams = { params: Promise<{ locale: string }> };
const localeOf = async ({ params }: LocaleParams) => {
  const { locale } = await params;
  return isLocale(locale) ? locale : 'nl';
};

export const metadata = paginaMeta({
  titel: 'Contact',
  omschrijving: 'Vragen over een wasmachinekast, je bestelling of de levering? Bel, mail of stuur een bericht via het contactformulier. We reageren binnen 24 uur.',
  pad: '/contact',
});

export default async function ContactPage(props: LocaleParams) {
  const locale = await localeOf(props);
  const translations = getTranslationsFor(locale);
  
  return <ContactClient translations={translations} locale={locale} />;
}