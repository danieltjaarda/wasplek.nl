import { NextRequest, NextResponse } from 'next/server';
import { getRenderedImage } from '@/lib/feedStore';

/**
 * GET /api/rendered-image/[id]
 * 
 * Serves a pre-rendered feed image from Redis.
 * The [id] is the variant key used when rendering.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Remove .jpg extension if present
  const variantKey = id.replace(/\.jpg$/, '');

  try {
    const base64 = await getRenderedImage(variantKey);

    if (!base64) {
      return new NextResponse('Image not found', { status: 404 });
    }

    const imageBuffer = Buffer.from(base64, 'base64');

    return new NextResponse(imageBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        'Content-Length': imageBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error('Error serving rendered image:', error);
    return new NextResponse('Error', { status: 500 });
  }
}


