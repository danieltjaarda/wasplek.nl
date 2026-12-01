import { NextRequest, NextResponse } from 'next/server';
import {
  getAllCollections,
  getCollectionByHandle,
  getProductsForCollection,
} from '@/lib/productStore';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

function checkAuth(request: NextRequest): boolean {
  const secret =
    request.headers.get('x-admin-secret') ||
    request.nextUrl.searchParams.get('secret');
  return !!ADMIN_SECRET && secret === ADMIN_SECRET;
}

// ============================================================
// GET /api/admin/collections — List all collections
// ============================================================
export async function GET(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const handle = request.nextUrl.searchParams.get('handle');

    // If handle is specified, return that collection + its products
    if (handle) {
      const collection = await getCollectionByHandle(handle);
      if (!collection) {
        return NextResponse.json(
          { error: `Collection "${handle}" niet gevonden` },
          { status: 404 }
        );
      }

      const products = await getProductsForCollection(handle);

      return NextResponse.json({
        success: true,
        collection,
        products,
        productCount: products.length,
      });
    }

    // Otherwise list all collections
    const collections = await getAllCollections();

    return NextResponse.json({
      success: true,
      collections,
      count: collections.length,
    });
  } catch (error) {
    console.error('❌ Error listing collections:', error);
    return NextResponse.json(
      { error: 'Failed to list collections' },
      { status: 500 }
    );
  }
}



