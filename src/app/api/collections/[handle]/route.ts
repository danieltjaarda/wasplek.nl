import { NextRequest, NextResponse } from 'next/server';
import { getCollectionByHandle, getProductsForCollection, getAllProducts } from '@/lib/productStore';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ handle: string }> }
) {
  try {
    const { handle } = await params;
    
    console.log(`🔍 Fetching collection: ${handle} from own backend`);

    const collection = await getCollectionByHandle(handle);

    if (!collection) {
      console.log('❌ Collection not found:', handle);
      
      // Fallback: if collection is "shop-alles" or similar, return all products
      if (handle === 'shop-alles' || handle === 'all') {
        const allProducts = await getAllProducts();
        const products = allProducts.map(transformProduct);
        return NextResponse.json({
          success: true,
          collection: { id: 'all', title: 'Shop Alles', handle: 'shop-alles', description: '' },
          products,
        });
      }

      return NextResponse.json({ error: 'Collection not found' }, { status: 404 });
    }

    const storedProducts = await getProductsForCollection(handle);
    const products = storedProducts.map(transformProduct);

    console.log(`✅ Found ${products.length} products in collection '${handle}'`);

    return NextResponse.json({
      success: true,
      collection: {
        id: collection.id,
        title: collection.title,
        handle: collection.handle,
        description: collection.description,
      },
      products,
    });

  } catch (error) {
    console.error('❌ Collection API error:', error);
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

// Transform StoredProduct → format the frontend expects
function transformProduct(p: any) {
  const variants = (p.variants || []).map((v: any) => ({
    id: v.id,
    title: v.title,
    price: v.price,
    compareAtPrice: v.compareAtPrice || null,
    available: v.available,
    quantityAvailable: v.quantityAvailable,
    selectedOptions: v.selectedOptions || [],
    fotos: v.fotos,
    imageUrl: v.image?.url || undefined,
  }));

  const options = (p.options || []).map((o: any) => ({
    name: o.name,
    values: o.values,
  }));

  return {
    id: p.shopifyId || p.id,
    handle: p.handle,
    variantId: variants[0]?.id,
    name: p.name,
    price: p.price,
    compareAtPrice: p.compareAtPrice || undefined,
    description: p.description || 'Geen beschrijving beschikbaar',
    image: p.image || '/placeholder.jpg',
    images: (p.images || []).map((img: any) => ({
      url: img.url,
      altText: img.altText || p.name,
    })),
    tags: p.tags || [],
    category: p.category || 'Product',
    stock: p.stock || 0,
    rating: p.rating || 0,
    reviews: p.reviews || 0,
    variants,
    options,
    isDeskOne: p.isDeskOne || false,
    isSeatPro: p.isSeatPro || false,
    kast: p.kast,
    addOns: p.addOns ? p.addOns.map((addon: any) => ({
      id: addon.id,
      variantId: addon.id,
      name: addon.name,
      handle: addon.handle,
      description: addon.description,
      price: addon.price,
      compareAtPrice: addon.compareAtPrice || null,
      image: addon.image || '/placeholder.jpg',
      rating: addon.rating || 0,
      discount: addon.discount || null,
    })) : undefined,
  };
}
