import { notFound } from 'next/navigation';

// Elk adres dat geen pagina is komt hier uit en krijgt de 404-pagina van de
// site (met kop en voet), in plaats van een kale standaardmelding.
export default function UnknownPage() {
  notFound();
}
