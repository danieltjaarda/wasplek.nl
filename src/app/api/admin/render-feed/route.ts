import { SITE } from '@/lib/site';
import { NextRequest, NextResponse } from 'next/server';
import { saveRenderedImage, saveRenderedMap, getRenderedMap } from '@/lib/feedStore';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';
const BASE_URL = SITE.url;

function isAuthorized(request: NextRequest): boolean {
  const secret =
    request.headers.get('x-admin-secret') ||
    new URL(request.url).searchParams.get('secret') ||
    '';
  return !!ADMIN_SECRET && secret === ADMIN_SECRET;
}

/**
 * POST /api/admin/render-feed?secret=...
 * 
 * Receives pre-rendered images from the client (browser Canvas rendering).
 * Body: { images: [{ key: string, base64: string }], isFirstBatch?: boolean }
 * Saves them to Redis and MERGES into the rendered map.
 */
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const images: { key: string; base64: string }[] = body.images || [];
    const isFirstBatch: boolean = body.isFirstBatch || false;

    if (images.length === 0) {
      return NextResponse.json({ error: 'Geen afbeeldingen ontvangen' }, { status: 400 });
    }

    // On first batch, start fresh. On subsequent batches, merge with existing map.
    let renderedMap: Record<string, string> = {};
    if (!isFirstBatch) {
      const existing = await getRenderedMap();
      if (existing) renderedMap = { ...existing };
    }

    let saved = 0;

    for (const img of images) {
      try {
        await saveRenderedImage(img.key, img.base64);
        renderedMap[img.key] = `${BASE_URL}/api/rendered-image/${img.key}.jpg`;
        saved++;
      } catch (e) {
        console.error(`Failed to save ${img.key}:`, e);
      }
    }

    await saveRenderedMap(renderedMap);

    return NextResponse.json({
      success: true,
      rendered: saved,
      failed: images.length - saved,
      total: images.length,
      mapSize: Object.keys(renderedMap).length,
    });
  } catch (error: any) {
    console.error('Render save error:', error);
    return NextResponse.json({ error: error.message || 'Opslaan mislukt' }, { status: 500 });
  }
}
