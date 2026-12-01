import { NextRequest, NextResponse } from 'next/server';
import {
  getProductByIdRaw,
  getProductByHandleRaw,
  saveProduct,
  deleteProduct,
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

interface RouteParams {
  params: Promise<{ id: string }>;
}

// ============================================================
// GET /api/admin/products/[id] — Get single product (by ID or handle)
// ============================================================
export async function GET(request: NextRequest, { params }: RouteParams) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;

    // Try by ID first, then by handle
    let product = await getProductByIdRaw(id);
    if (!product) {
      product = await getProductByHandleRaw(id);
    }

    if (!product) {
      return NextResponse.json(
        { error: `Product "${id}" niet gevonden` },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error('❌ Error fetching product:', error);
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    );
  }
}

// ============================================================
// PUT /api/admin/products/[id] — Update a product
// ============================================================
export async function PUT(request: NextRequest, { params }: RouteParams) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    // Find existing product
    let existing = await getProductByIdRaw(id);
    if (!existing) {
      existing = await getProductByHandleRaw(id);
    }

    if (!existing) {
      return NextResponse.json(
        { error: `Product "${id}" niet gevonden` },
        { status: 404 }
      );
    }

    // Merge updates into existing product
    const updated: StoredProduct = {
      ...existing,
      name: body.name ?? existing.name,
      handle: body.handle ?? existing.handle,
      description: body.description ?? existing.description,
      descriptionHtml: body.descriptionHtml ?? existing.descriptionHtml,
      price: body.price !== undefined ? parseFloat(body.price) : existing.price,
      compareAtPrice:
        body.compareAtPrice !== undefined
          ? body.compareAtPrice
            ? parseFloat(body.compareAtPrice)
            : null
          : existing.compareAtPrice,
      currency: body.currency ?? existing.currency,
      category: body.category ?? existing.category,
      productType: body.productType ?? existing.productType,
      vendor: body.vendor ?? existing.vendor,
      tags: body.tags ?? existing.tags,
      image: body.image ?? existing.image,
      images: body.images ?? existing.images,
      videoUrl: body.videoUrl !== undefined ? body.videoUrl : existing.videoUrl,
      videoPoster:
        body.videoPoster !== undefined
          ? body.videoPoster
          : existing.videoPoster,
      stock: body.stock ?? existing.stock,
      rating: body.rating ?? existing.rating,
      reviews: body.reviews ?? existing.reviews,
      variants: body.variants ?? existing.variants,
      options: body.options ?? existing.options,
      isDeskOne: body.isDeskOne ?? existing.isDeskOne,
      isSeatPro: body.isSeatPro ?? existing.isSeatPro,
      addOns: body.addOns !== undefined ? body.addOns : existing.addOns,
      seo: body.seo ?? existing.seo,
      metafields: body.metafields ?? existing.metafields,
      updatedAt: new Date().toISOString(),
    };

    await saveProduct(updated);
    revalidateStorefront(`product bijgewerkt: ${updated.handle}`);

    return NextResponse.json({
      success: true,
      message: `Product "${updated.name}" bijgewerkt`,
      product: updated,
    });
  } catch (error) {
    console.error('❌ Error updating product:', error);
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    );
  }
}

// ============================================================
// DELETE /api/admin/products/[id] — Delete a product
// ============================================================
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;

    // Find existing product
    let existing = await getProductByIdRaw(id);
    if (!existing) {
      existing = await getProductByHandleRaw(id);
    }

    if (!existing) {
      return NextResponse.json(
        { error: `Product "${id}" niet gevonden` },
        { status: 404 }
      );
    }

    await deleteProduct(existing.id);
    revalidateStorefront(`product verwijderd: ${existing.handle}`);

    return NextResponse.json({
      success: true,
      message: `Product "${existing.name}" verwijderd`,
      deletedId: existing.id,
    });
  } catch (error) {
    console.error('❌ Error deleting product:', error);
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    );
  }
}



