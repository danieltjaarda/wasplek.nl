import { paginaMeta } from '@/lib/seo';

// Afrekenen hoort niet in zoekmachines.
export const metadata = paginaMeta({
  titel: 'Afrekenen',
  omschrijving: 'Veilig afrekenen bij Wasplek.',
  pad: '/checkout',
  nietIndexeren: true,
});

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}










