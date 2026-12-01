import { NextResponse } from 'next/server';
import { getAllProducts } from '@/lib/productStore';
import { hasStock } from '@/lib/stock';

export const revalidate = 0;
export const dynamic = 'force-dynamic';

// Custom sorting for homepage top products
const customProductOrder = [
  'DeskOne Bureau',
  'SeatPro ergonomische bureau stoel',
  'DeskPro',
  'Monitorarm - Enkel'
];

export async function GET() {
  try {
    console.log('🛍️ Fetching products from own backend (Redis)...');

    const storedProducts = await getAllProducts();

    if (!storedProducts || storedProducts.length === 0) {
      console.log('⚠️ No products found in store');
      return NextResponse.json({
        success: false,
        products: [],
        count: 0,
        message: 'No products found - import products via /admin'
      });
    }

    // Transform StoredProduct to the format the frontend expects
    const products = storedProducts.map(p => ({
      id: p.shopifyId || p.id, // Use original Shopify GID if available for compatibility
      name: p.name,
      description: p.description || 'Geen beschrijving',
      image: p.image || '/wasplek-icon-180.png',
      images: (p.images || []).map(img => ({ url: img.url, altText: img.altText || undefined })),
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
        quantityAvailable: v.quantityAvailable,
        selectedOptions: v.selectedOptions || [],
        fotos: v.fotos,
        imageUrl: v.image?.url || undefined,
      })),
      isDeskOne: p.isDeskOne || false,
      isSeatPro: p.isSeatPro || false,
      kast: p.kast,
      addOns: p.addOns ? p.addOns.map(addon => ({
        id: addon.id,
        name: addon.name,
        price: addon.price,
        compareAtPrice: addon.compareAtPrice || null,
        image: addon.image || '/wasplek-icon-180.png',
        rating: addon.rating || 0,
        discount: addon.discount || null,
        handle: addon.handle,
        description: addon.description,
      })) : null,
    }));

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

    console.log(`✅ Loaded ${sortedProducts.length} products from own backend`);

    return NextResponse.json({
      success: true,
      products: sortedProducts,
      count: sortedProducts.length,
      message: 'Products loaded successfully!'
    });

  } catch (error) {
    console.error('❌ Error loading products:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
