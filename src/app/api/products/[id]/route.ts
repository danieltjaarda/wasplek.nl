import { NextResponse } from 'next/server';
import { getProductByHandle, getProductById } from '@/lib/productStore';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    
    console.log(`🔍 Fetching product: ${id} from own backend`);

    // Try by handle first (most common from frontend), then by ID
    let storedProduct = await getProductByHandle(id);
    if (!storedProduct) {
      storedProduct = await getProductById(id);
    }
    // Also try with shopify_ prefix
    if (!storedProduct) {
      storedProduct = await getProductById(`shopify_${id}`);
    }

    if (!storedProduct) {
      console.log('❌ Product not found:', id);
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    // Transform to the format the frontend expects
    const product = {
      id: storedProduct.shopifyId || storedProduct.id,
      title: storedProduct.name,
      handle: storedProduct.handle,
      description: storedProduct.description,
      descriptionHtml: storedProduct.descriptionHtml || storedProduct.description,
      vendor: storedProduct.vendor || 'Wasplek',
      productType: storedProduct.productType || storedProduct.category,
      tags: storedProduct.tags || [],
      createdAt: storedProduct.createdAt,
      updatedAt: storedProduct.updatedAt,
      seo: storedProduct.seo || {},
      priceRange: {
        minVariantPrice: {
          amount: storedProduct.price.toString(),
          currencyCode: storedProduct.currency || 'EUR',
        },
        maxVariantPrice: {
          amount: (storedProduct.variants?.length > 0 
            ? Math.max(...storedProduct.variants.map(v => v.price)) 
            : storedProduct.price
          ).toString(),
          currencyCode: storedProduct.currency || 'EUR',
        },
      },
      images: (storedProduct.images || []).map(img => ({
        url: img.url,
        altText: img.altText || storedProduct.name,
        width: img.width || null,
        height: img.height || null,
      })),
      variants: (storedProduct.variants || []).map(v => ({
        id: v.id,
        title: v.title,
        price: { amount: v.price.toString(), currencyCode: storedProduct.currency || 'EUR' },
        compareAtPrice: v.compareAtPrice ? { amount: v.compareAtPrice.toString(), currencyCode: storedProduct.currency || 'EUR' } : null,
        availableForSale: v.available,
        quantityAvailable: v.quantityAvailable,
        selectedOptions: v.selectedOptions || [],
        fotos: v.fotos,
        image: v.image ? { url: v.image.url, altText: v.image.altText || '' } : null,
        weight: v.weight || null,
        weightUnit: v.weightUnit || null,
        sku: v.sku || null,
      })),
      options: (storedProduct.options || []).map(o => ({
        id: o.name,
        name: o.name,
        values: o.values,
      })),
      metafields: storedProduct.metafields || {},
      kast: storedProduct.kast,
    };

    console.log(`✅ Product loaded: ${product.title}`);

    return NextResponse.json({ success: true, product });

  } catch (error) {
    console.error('❌ Error fetching product:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
