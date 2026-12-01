import { NextRequest, NextResponse } from 'next/server';
import {
  getAllProductsRaw,
  saveProduct,
  generateProductId,
  StoredProduct,
} from '@/lib/productStore';
import { revalidateStorefront } from '@/lib/storefrontCache';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

function checkAuth(request: NextRequest): boolean {
  const secret =
    request.headers.get('x-admin-secret') ||
    request.nextUrl.searchParams.get('secret');
  return !!ADMIN_SECRET && secret === ADMIN_SECRET;
}

// ============================================================
// GET /api/admin/products — List all products
// ============================================================
export async function GET(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const products = await getAllProductsRaw();

    // Optional filters
    const category = request.nextUrl.searchParams.get('category');
    const search = request.nextUrl.searchParams.get('search');

    let filtered = products;

    if (category) {
      filtered = filtered.filter(
        (p) => p.category.toLowerCase() === category.toLowerCase()
      );
    }

    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.handle.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return NextResponse.json({
      success: true,
      products: filtered,
      count: filtered.length,
      totalCount: products.length,
    });
  } catch (error) {
    console.error('❌ Error listing products:', error);
    return NextResponse.json(
      { error: 'Failed to list products' },
      { status: 500 }
    );
  }
}

// ============================================================
// POST /api/admin/products — Create a new product
// ============================================================
export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Validate required fields
    if (!body.name || !body.handle || body.price === undefined) {
      return NextResponse.json(
        {
          error: 'Missing required fields: name, handle, price',
        },
        { status: 400 }
      );
    }

    // Check for duplicate handle
    const existing = await getAllProductsRaw();
    if (existing.some((p) => p.handle === body.handle)) {
      return NextResponse.json(
        { error: `Product with handle "${body.handle}" already exists` },
        { status: 409 }
      );
    }

    const now = new Date().toISOString();

    const product: StoredProduct = {
      id: body.id || generateProductId(),
      handle: body.handle,
      name: body.name,
      description: body.description || '',
      descriptionHtml: body.descriptionHtml || undefined,
      price: parseFloat(body.price),
      compareAtPrice: body.compareAtPrice
        ? parseFloat(body.compareAtPrice)
        : null,
      currency: body.currency || 'EUR',
      category: body.category || 'Uncategorized',
      productType: body.productType || undefined,
      vendor: body.vendor || 'Wasplek',
      tags: body.tags || [],
      image: body.image || '/placeholder.jpg',
      images: body.images || [],
      videoUrl: body.videoUrl || undefined,
      videoPoster: body.videoPoster || undefined,
      stock: body.stock ?? 10,
      rating: body.rating ?? 0,
      reviews: body.reviews ?? 0,
      variants: body.variants || [],
      options: body.options || [],
      isDeskOne: body.isDeskOne || false,
      isSeatPro: body.isSeatPro || false,
      addOns: body.addOns || undefined,
      seo: body.seo || undefined,
      metafields: body.metafields || undefined,
      createdAt: now,
      updatedAt: now,
      source: 'manual',
    };

    await saveProduct(product);
    revalidateStorefront(`product toegevoegd: ${product.handle}`);

    return NextResponse.json({
      success: true,
      message: `Product "${product.name}" aangemaakt`,
      product,
    }, { status: 201 });
  } catch (error) {
    console.error('❌ Error creating product:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
}



