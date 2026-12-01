import { Product } from '@/types';
import { hasStock } from '@/lib/stock';

// ============================================================
// Product Service — hybrid approach (v2):
//   - Client-side (browser): fetch via API routes (relative URLs work in browser)
//   - Server-side (sitemap, etc.): direct Redis access
// ============================================================

const isServer = typeof window === 'undefined';

// Custom sorting for homepage top products
// (De kasten staan al in de goede volgorde in de catalogus.)
const customProductOrder = [
  'DeskOne Bureau',
  'SeatPro ergonomische bureau stoel',
  'DeskPro',
  'Monitorarm - Enkel'
];

/** Wat leverbaar is staat vooraan; de onderlinge volgorde blijft verder gelijk. */
function inStockFirst(products: Product[]): Product[] {
  return [...products].sort((a, b) => Number(hasStock(b)) - Number(hasStock(a)));
}

// ---- Server-side helpers (direct Redis) ----
async function getProductsFromRedis(): Promise<any[]> {
  const { getAllProducts } = await import('@/lib/productStore');
  const stored = await getAllProducts();
  return stored.map(p => ({
    id: p.shopifyId || p.id,
    name: p.name,
    description: p.description || 'Geen beschrijving',
    image: p.image || '/wasplek-icon-180.png',
    images: (p.images || []).map(img => ({ url: img.url, altText: img.altText || '' })),
    videoUrl: p.videoUrl || undefined,
    videoPoster: p.videoPoster || undefined,
    price: p.price,
    compareAtPrice: p.compareAtPrice || undefined,
    handle: p.handle,
    options: p.options || [],
    variants: (p.variants || []).map(v => ({
      id: v.id,
      title: v.title,
      price: v.price,
      compareAtPrice: v.compareAtPrice || null,
      available: v.available,
      availableForSale: v.available,
      quantityAvailable: v.quantityAvailable,
      selectedOptions: v.selectedOptions || [],
      fotos: v.fotos,
      image: v.image ? { url: v.image.url, altText: v.image.altText } : null,
      imageUrl: v.image?.url,
    })),
    ...(p.isDeskOne ? { isDeskOne: true } : {}),
    ...(p.isSeatPro ? { isSeatPro: true } : {}),
    ...(p.addOns ? { addOns: p.addOns } : {}),
    kast: p.kast,
    category: p.category || 'Product',
    stock: p.stock ?? 10,
    rating: p.rating ?? 4.0,
    reviews: p.reviews ?? 150,
    tags: p.tags,
  }));
}

async function getCollectionFromRedis(handle: string): Promise<any[]> {
  const { getProductsForCollection } = await import('@/lib/productStore');
  const stored = await getProductsForCollection(handle);
  return stored.map(p => ({
    id: p.shopifyId || p.id,
    name: p.name,
    description: p.description || '',
    image: p.image || '/wasplek-icon-180.png',
    images: (p.images || []).map(img => ({ url: img.url, altText: img.altText || '' })),
    videoUrl: p.videoUrl,
    videoPoster: p.videoPoster,
    price: p.price,
    compareAtPrice: p.compareAtPrice || undefined,
    handle: p.handle,
    options: p.options || [],
    variants: (p.variants || []).map(v => ({
      id: v.id,
      title: v.title,
      price: v.price,
      compareAtPrice: v.compareAtPrice || null,
      available: v.available,
      availableForSale: v.available,
      quantityAvailable: v.quantityAvailable,
      selectedOptions: v.selectedOptions || [],
      fotos: v.fotos,
      image: v.image ? { url: v.image.url, altText: v.image.altText } : null,
      imageUrl: v.image?.url,
    })),
    ...(p.isDeskOne ? { isDeskOne: true } : {}),
    ...(p.isSeatPro ? { isSeatPro: true } : {}),
    ...(p.addOns ? { addOns: p.addOns } : {}),
    kast: p.kast,
    category: p.category || 'Product',
    stock: p.stock ?? 10,
    rating: p.rating ?? 4.0,
    reviews: p.reviews ?? 150,
    tags: p.tags,
  }));
}

async function getProductFromRedis(handle: string): Promise<any | null> {
  const { getProductByHandle, getProductById } = await import('@/lib/productStore');
  let p = await getProductByHandle(handle);
  if (!p) p = await getProductById(handle);
  if (!p) p = await getProductById(`shopify_${handle}`);
  if (!p) return null;
  return {
    id: p.shopifyId || p.id,
    title: p.name,
    handle: p.handle,
    description: p.description,
    descriptionHtml: p.descriptionHtml || p.description,
    productType: p.productType || p.category,
    tags: p.tags || [],
    priceRange: {
      minVariantPrice: { amount: p.price.toString(), currencyCode: p.currency || 'EUR' },
    },
    images: (p.images || []).map(img => ({ url: img.url, altText: img.altText || p.name })),
    variants: (p.variants || []).map(v => ({
      id: v.id,
      title: v.title,
      price: { amount: v.price.toString(), currencyCode: p.currency || 'EUR' },
      compareAtPrice: v.compareAtPrice ? { amount: v.compareAtPrice.toString(), currencyCode: p.currency || 'EUR' } : null,
      availableForSale: v.available,
      available: v.available,
      quantityAvailable: v.quantityAvailable,
      selectedOptions: v.selectedOptions || [],
      fotos: v.fotos,
      image: v.image ? { url: v.image.url, altText: v.image.altText || '' } : null,
    })),
    options: (p.options || []).map(o => ({ name: o.name, values: o.values })),
    isDeskOne: p.isDeskOne,
    isSeatPro: p.isSeatPro,
    kast: p.kast,
  };
}

// ============================================================
// Public API — same function signatures as before
// ============================================================

// Fetch products from a specific collection
export async function getShopifyCollection(collectionHandle: string): Promise<Product[]> {
  try {
    console.log(`🔍 Fetching collection '${collectionHandle}'...`);

    if (isServer) {
      const products = await getCollectionFromRedis(collectionHandle);
      console.log(`✅ ${products.length} products loaded from collection '${collectionHandle}' (server)`);
      return inStockFirst(products.map(transformProduct));
    }

    // Client-side: use API fetch (relative URL works in browser)
    const response = await fetch(`/api/collections/${collectionHandle}`);
    if (!response.ok) return [];
    const data = await response.json();
    if (!data.success || !data.products) return [];
    console.log(`✅ ${data.products.length} products loaded from collection '${collectionHandle}'`);
    return inStockFirst(data.products.map(transformProduct));
  } catch (error) {
    console.error('❌ Error fetching collection:', error);
    return [];
  }
}

// Fetch all products
export async function getShopifyProducts(limit: number = 20): Promise<Product[]> {
  try {
    console.log('🔍 Fetching products from backend...');

    let rawProducts: any[];

    if (isServer) {
      rawProducts = await getProductsFromRedis();
      console.log(`✅ ${rawProducts.length} products loaded (server)`);
    } else {
      // Client-side: use API fetch
      const response = await fetch('/api/products-test');
      if (!response.ok) return [];
      const data = await response.json();
      if (!data.success || !data.products) return [];
      rawProducts = data.products;
      console.log(`✅ ${rawProducts.length} products loaded`);
    }

    const products = rawProducts.map(transformProduct);

    // Apply custom sorting
    const sortedProducts = products.sort((a, b) => {
      // Wat leverbaar is staat vooraan, uitverkocht achteraan.
      const stockDifference = Number(hasStock(b)) - Number(hasStock(a));
      if (stockDifference !== 0) return stockDifference;
      const indexA = customProductOrder.indexOf(a.name);
      const indexB = customProductOrder.indexOf(b.name);
      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return 0;
    });

    return sortedProducts.slice(0, limit);
  } catch (error) {
    console.error('❌ Error fetching products:', error);
    return [];
  }
}

// Fetch a single product by handle
export async function getShopifyProduct(handle: string): Promise<Product | null> {
  try {
    console.log(`🔍 Fetching product '${handle}'...`);

    if (isServer) {
      const p = await getProductFromRedis(handle);
      if (!p) return null;
      console.log(`✅ Product loaded: ${p.title} (server)`);
      return {
        id: p.id,
        handle: p.handle,
        variantId: p.variants?.[0]?.id,
        name: p.title,
        description: p.description,
        image: p.images?.[0]?.url || '/wasplek-icon-180.png',
        images: p.images?.map((img: any) => ({ url: img.url, altText: img.altText })) || [],
        price: parseFloat(p.priceRange?.minVariantPrice?.amount || '0'),
        category: p.productType || 'Product',
        stock: 10,
        rating: 0,
        reviews: 0,
        variants: (p.variants || []).map((v: any) => ({
          id: v.id,
          title: v.title,
          price: parseFloat(v.price?.amount || v.price?.toString() || '0'),
          compareAtPrice: v.compareAtPrice ? parseFloat(v.compareAtPrice.amount || v.compareAtPrice.toString()) : undefined,
          available: v.availableForSale ?? v.available ?? true,
          availableForSale: v.availableForSale ?? v.available ?? true,
          quantityAvailable: typeof v.quantityAvailable === 'number' ? v.quantityAvailable : undefined,
          selectedOptions: v.selectedOptions || [],
          fotos: v.fotos,
          image: v.image ? { url: v.image.url, altText: v.image.altText } : null,
          imageUrl: v.image?.url,
        })),
        options: (p.options || []).map((o: any) => ({ name: o.name, values: o.values })),
        isDeskOne: p.isDeskOne || undefined,
        isSeatPro: p.isSeatPro || undefined,
        kast: p.kast || undefined,
      } as Product;
    }

    // Client-side: use API fetch
    const response = await fetch(`/api/products/${handle}`);
    if (!response.ok) return null;
    const data = await response.json();
    if (!data.success || !data.product) return null;

    const p = data.product;
    console.log(`✅ Product loaded: ${p.title}`);

    return {
      id: p.id,
      handle: p.handle,
      variantId: p.variants?.[0]?.id,
      name: p.title,
      description: p.description,
      image: p.images?.[0]?.url || '/wasplek-icon-180.png',
      images: p.images?.map((img: any) => ({ url: img.url, altText: img.altText })) || [],
      price: parseFloat(p.priceRange?.minVariantPrice?.amount || '0'),
      category: p.productType || 'Product',
      stock: p.variants?.some((v: any) => v.availableForSale) ? 10 : 0,
      rating: 0,
      reviews: 0,
      variants: (p.variants || []).map((v: any) => ({
        id: v.id,
        title: v.title,
        price: parseFloat(v.price?.amount || v.price?.toString() || '0'),
        compareAtPrice: v.compareAtPrice ? parseFloat(v.compareAtPrice.amount || v.compareAtPrice.toString()) : undefined,
        available: v.availableForSale ?? v.available ?? true,
        availableForSale: v.availableForSale ?? v.available ?? true,
        quantityAvailable: typeof v.quantityAvailable === 'number' ? v.quantityAvailable : undefined,
        selectedOptions: v.selectedOptions || [],
        fotos: v.fotos,
        image: v.image ? { url: v.image.url, altText: v.image.altText } : null,
        imageUrl: v.image?.url,
      })),
      options: (p.options || []).map((o: any) => ({ name: o.name, values: o.values })),
      isDeskOne: p.isDeskOne || undefined,
      isSeatPro: p.isSeatPro || undefined,
    } as Product;
  } catch (error) {
    console.error('❌ Error fetching product:', error);
    return null;
  }
}

// Transform a product from API format → Product type
function transformProduct(product: any): Product {
  const variants = (product.variants || []).map((v: any) => ({
    id: v.id,
    title: v.title,
    price: typeof v.price === 'number' ? v.price : parseFloat(v.price || '0'),
    compareAtPrice: v.compareAtPrice ? (typeof v.compareAtPrice === 'number' ? v.compareAtPrice : parseFloat(v.compareAtPrice)) : null,
    available: v.available ?? v.availableForSale ?? true,
    availableForSale: v.available ?? v.availableForSale ?? true,
    quantityAvailable: typeof v.quantityAvailable === 'number' ? v.quantityAvailable : undefined,
    selectedOptions: v.selectedOptions || [],
    fotos: v.fotos,
    image: v.image ? { url: v.image.url || v.imageUrl, altText: v.image.altText } : null,
    imageUrl: v.imageUrl || v.image?.url,
  }));

  const images = (product.images || []).map((img: any) => {
    if (typeof img === 'string') return { url: img, altText: '' };
    return { url: img.url, altText: img.altText || '' };
  });

  return {
    id: product.id,
    handle: product.handle,
    variantId: variants[0]?.id,
    name: product.name || product.title,
    description: product.description || '',
    image: images[0]?.url || product.image || '/wasplek-icon-180.png',
    images,
    price: typeof product.price === 'number' ? product.price : parseFloat(product.price || '0'),
    compareAtPrice: product.compareAtPrice ? parseFloat(product.compareAtPrice) : undefined,
    category: product.category || 'Product',
    stock: product.stock ?? 10,
    rating: product.rating ?? 4.0,
    reviews: product.reviews ?? 0,
    variants,
    options: (product.options || []).map((o: any) => ({ name: o.name, values: o.values })),
    ...(product.isDeskOne ? { isDeskOne: true } : {}),
    ...(product.isSeatPro ? { isSeatPro: true } : {}),
    ...(product.addOns ? { addOns: product.addOns } : {}),
    kast: product.kast || undefined,
    videoUrl: product.videoUrl,
    videoPoster: product.videoPoster,
    tags: product.tags,
  } as Product;
}

export function isShopifyConfigured(): boolean {
  return true; // Always configured — we use our own backend now
}
