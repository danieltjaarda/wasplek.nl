import { NextRequest, NextResponse } from 'next/server';
import {
  getAllFeedOverrides,
  getFeedOverride,
  saveFeedOverride,
  deleteFeedOverride,
  getFeedSettings,
  saveFeedSettings,
  getDesignTemplate,
  saveDesignTemplate,
  FeedOverride,
  FeedSettings,
  DesignTemplate,
} from '@/lib/feedStore';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

function isAuthorized(request: NextRequest): boolean {
  const secret =
    request.headers.get('x-admin-secret') ||
    new URL(request.url).searchParams.get('secret') ||
    '';
  return !!ADMIN_SECRET && secret === ADMIN_SECRET;
}

/**
 * GET /api/admin/feed-overrides?secret=...
 * 
 * Returns all feed overrides and global settings.
 * Optional: ?productId=xxx to get a single override.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const productId = new URL(request.url).searchParams.get('productId');

    if (productId) {
      const override = await getFeedOverride(productId);
      const settings = await getFeedSettings();
      return NextResponse.json({ success: true, override, settings });
    }

    const [overrides, settings, designTemplate] = await Promise.all([
      getAllFeedOverrides(),
      getFeedSettings(),
      getDesignTemplate(),
    ]);

    return NextResponse.json({ success: true, overrides, settings, designTemplate });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/admin/feed-overrides
 * 
 * Create or update a feed override for a product.
 * Body: { override: FeedOverride } or { settings: FeedSettings }
 */
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const body = await request.json();

    // Update global settings
    if (body.settings) {
      const settings = await saveFeedSettings(body.settings as FeedSettings);
      return NextResponse.json({ success: true, settings });
    }

    // Save design template
    if (body.designTemplate) {
      const template = await saveDesignTemplate(body.designTemplate as DesignTemplate);
      return NextResponse.json({ success: true, designTemplate: template });
    }

    // Save override
    if (body.override) {
      const override = body.override as FeedOverride;
      if (!override.productId) {
        return NextResponse.json({ error: 'productId is verplicht' }, { status: 400 });
      }
      const saved = await saveFeedOverride(override);
      return NextResponse.json({ success: true, override: saved });
    }

    return NextResponse.json({ error: 'Geef override of settings mee' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/feed-overrides?productId=xxx&secret=...
 * 
 * Delete a feed override for a product.
 */
export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const productId = new URL(request.url).searchParams.get('productId');
    if (!productId) {
      return NextResponse.json({ error: 'productId is verplicht' }, { status: 400 });
    }

    await deleteFeedOverride(productId);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

