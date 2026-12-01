import { paginaMeta } from '@/lib/seo';

// De bevestiging van een bestelling hoort niet in zoekmachines.
export const metadata = paginaMeta({
  titel: 'Bedankt voor je bestelling',
  omschrijving: 'De bevestiging van je bestelling bij Wasplek.',
  pad: '/order-confirmation',
  nietIndexeren: true,
});

export default function BevestigingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
