import { NextResponse } from 'next/server';
import { getAllCollections } from '@/lib/productStore';

export async function GET() {
  try {
    console.log('🔍 Fetching all collections from own backend...');

    const collections = await getAllCollections();

    console.log(`✅ Found ${collections.length} collections`);

    return NextResponse.json({
      success: true,
      collections: collections.map(c => ({
        id: c.id,
        title: c.title,
        handle: c.handle,
        description: c.description,
      })),
    });

  } catch (error) {
    console.error('❌ Error fetching collections:', error);
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}
