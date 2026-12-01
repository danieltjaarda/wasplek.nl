/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.shopify.com' },
      { protocol: 'https', hostname: '*.cdn.shopify.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
    deviceSizes: [360, 640, 828, 1080, 1200, 1920],
    imageSizes: [64, 80, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 365, // 1 year
  },
  // Redirects
  async redirects() {
    return [
      // Eén adres voor de site: www.wasplek.nl gaat naar wasplek.nl.
      { source: '/:path*', has: [{ type: 'host', value: 'www.wasplek.nl' }], destination: 'https://wasplek.nl/:path*', permanent: true },
      // De winkel verkoopt wasmachinekasten. Pagina's uit de tijd van de bureaus en stoelen
      // (overzichten, app, quiz, vergelijking, blog, handleidingen, acties) bestaan hier niet meer
      // en leiden naar de pagina die er het dichtst bij ligt.
      ...['/shop-alles', '/verstelbare-bureaus', '/bureaustoelen', '/products', '/collections/:handle*', '/vergelijking', '/kortingen', '/montagehandleidingen', '/3d-viewer']
        .map(source => ({ source, destination: '/wasmachinekasten', permanent: false })),
      // De artikelen staan onder /advies.
      { source: '/blog', destination: '/advies', permanent: false },
      { source: '/blog/:id*', destination: '/advies', permanent: false },
      // De kasten hadden eerst de naam van de leverancier in hun adres.
      { source: '/products/wasdroom-:rest', destination: '/products/wasmachinekast-:rest', permanent: false },
      // De informatiepagina's hadden eerst Engelse adressen.
      { source: '/shipping', destination: '/verzending', permanent: false },
      { source: '/returns', destination: '/retourneren', permanent: false },
      { source: '/terms', destination: '/algemene-voorwaarden', permanent: false },
      { source: '/b2b', destination: '/zakelijk', permanent: false },
      { source: '/quiz', destination: '/samenstellen', permanent: false },
      { source: '/download', destination: '/', permanent: false },
      { source: '/klaviyo-test', destination: '/', permanent: false },
      // Het taaldeel is alleen intern (zie rewrites): wie het typt gaat naar het gewone adres.
      { source: '/:locale(nl|sv)', destination: '/', permanent: false },
      { source: '/:locale(nl|sv)/:path*', destination: '/:path*', permanent: false },
    ];
  },
  // Alle pagina's staan intern onder /nl; de bezoeker ziet dat niet. Omdat de
  // taal zo in het pad zit en niet uit het verzoek wordt gelezen, kunnen de
  // pagina's vooraf worden klaargezet. (De opzet komt uit een winkel met twee
  // talen; deze winkel is alleen Nederlands.)
  async rewrites() {
    // Alles behalve de API, Next zelf en adressen die al een taaldeel hebben.
    const page = '/:path((?!api/|_next/|nl/|sv/).+)';
    // Een link met ?variant=... krijgt een eigen klaargezette pagina per variant.
    const variant = { type: 'query', key: 'variant', value: '(?<variant>[0-9]+)' };
    return {
      afterFiles: [
        { source: '/products/:id', has: [variant], destination: '/nl/products/:id/variant/:variant' },
        { source: '/', destination: '/nl' },
        { source: page, destination: '/nl/:path' },
      ],
    };
  },
  // Enable compression
  compress: true,
  // Server-side packages that should not be bundled
  serverExternalPackages: ['sharp'],
  // Experimental features
  experimental: {
    scrollRestoration: true,
    // Bij heen-en-weer klikken een pas bezochte pagina een halve minuut hergebruiken
    // in plaats van hem opnieuw bij de server op te halen.
    staleTimes: {
      dynamic: 30,
      static: 300,
    },
  },
}

module.exports = nextConfig
