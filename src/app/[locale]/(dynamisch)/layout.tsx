// Alle pagina's in deze map worden bij elk verzoek op de server getekend, zoals
// voorheen de hele site. De pagina's daarbuiten (home, productpagina's en de
// categoriepagina's) worden vooraf klaargezet en komen direct van het netwerk.
export const dynamic = 'force-dynamic';

export default function DynamischLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
