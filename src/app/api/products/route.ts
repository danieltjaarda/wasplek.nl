import { NextResponse } from 'next/server';
import { getAllProducts } from '@/lib/productStore';

export async function GET() {
  try {
    console.log('🔍 Fetching products from own backend...');

    const storedProducts = await getAllProducts();

    const products = storedProducts.map(p => ({
      id: p.shopifyId || p.id,
      name: p.name,
      description: p.description || 'Geen beschrijving',
      image: p.image || '/wasplek-icon-180.png',
      price: p.price,
      category: p.category || 'Product',
      stock: p.stock,
      rating: p.rating,
      reviews: p.reviews,
      handle: p.handle,
      tags: p.tags || [],
    }));

    console.log(`✅ Found ${products.length} products`);

    return NextResponse.json({ products, count: products.length });

  } catch (error) {
    console.error('❌ Error:', error);
    return NextResponse.json({
      products: [],
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}
