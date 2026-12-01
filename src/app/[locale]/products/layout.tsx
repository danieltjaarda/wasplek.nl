import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Wasmachinekasten | Wasplek',
  description: 'Bekijk alle wasmachinekasten van Wasplek: voor wasmachine en droger naast elkaar, gestapeld of los. Met 10 jaar garantie.',
  keywords: 'wasmachinekast, wasmachine kast, kast wasmachine droger',
  openGraph: {
    title: 'Alle Producten | Wasplek',
    description: 'Bekijk ons complete productassortiment met filters en categorieën',
    type: 'website',
    images: [
      {
        url: '/kasten/hero-desktop.jpg',
        width: 1920,
        height: 1288,
        alt: 'Wasplek Producten Overzicht',
      },
    ],
  },
};

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}










