import { kvGet, kvSet, kvDel, kvKeys } from './redis';

// ============================================================
// Feed Override types — per-product customizations for feeds
// ============================================================

export interface FeedOverride {
  productId: string;
  customPrice?: number | null;
  customSalePrice?: number | null;
  customImageUrl?: string | null;
  customTitle?: string | null;
  customDescription?: string | null;
  excludeFromFeed?: boolean;
  fbProductCategory?: string | null;
  updatedAt: string;
}

export interface FeedSettings {
  globalDiscountPercent: number;
  useCompareAtPrice: boolean;
  squareImageSize: number;
  squareImageBgColor: string;
  feedTitle: string;
  feedDescription: string;
  updatedAt: string;
}

// ============================================================
// Design Template — Visual overlay design for product images
// ============================================================

export interface DesignElement {
  id: string;
  type: 'price' | 'sale_badge' | 'logo' | 'text' | 'shape' | 'image';
  // Position (percentage of canvas, 0-100)
  x: number;
  y: number;
  width: number;
  height: number;
  // Visibility
  visible: boolean;
  // Style
  backgroundColor: string;
  textColor: string;
  fontSize: number;        // relative to canvas
  fontWeight: string;
  fontFamily?: string;     // e.g. 'Montserrat', 'Playfair Display', 'Arial'
  borderRadius: number;
  opacity: number;
  // Content (for text/price elements)
  content?: string;        // Static text or template like "{{price}}"
  // Image element specific
  imageUrl?: string;       // URL to uploaded PNG/JPG/SVG
  // Shape specific
  shape?: 'rectangle' | 'circle' | 'rounded';
  // Rotation (degrees)
  rotation?: number;
  // Shadow
  shadow?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
}

export interface DesignTemplate {
  id: string;
  name: string;
  // Canvas
  canvasSize: number;        // square canvas in px
  backgroundColor: string;
  // Background image treatment
  imagefit: 'contain' | 'cover' | 'fill';
  imagePadding: number;      // percentage padding around product image
  // Design elements (overlays)
  elements: DesignElement[];
  // Meta
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Pre-built template presets
// ============================================================

export const TEMPLATE_PRESETS: Record<string, DesignTemplate> = {
  clean: {
    id: 'preset_clean',
    name: 'Clean & Minimal',
    canvasSize: 1200,
    backgroundColor: '#FFFFFF',
    imagefit: 'contain',
    imagePadding: 8,
    elements: [
      {
        id: 'price_tag',
        type: 'price',
        x: 4, y: 82,
        width: 40, height: 14,
        visible: true,
        backgroundColor: '#1a1a1a',
        textColor: '#FFFFFF',
        fontSize: 5,
        fontWeight: '700',
        borderRadius: 8,
        opacity: 1,
        content: '€{{price}}',
        shadow: true,
        shadowColor: 'rgba(0,0,0,0.15)',
        shadowBlur: 10,
      },
      {
        id: 'sale_badge',
        type: 'sale_badge',
        x: 76, y: 4,
        width: 20, height: 10,
        visible: true,
        backgroundColor: '#e53e3e',
        textColor: '#FFFFFF',
        fontSize: 4,
        fontWeight: '800',
        borderRadius: 20,
        opacity: 1,
        content: '-{{discount}}%',
        shadow: true,
        shadowColor: 'rgba(0,0,0,0.2)',
        shadowBlur: 8,
      },
    ],
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  bold: {
    id: 'preset_bold',
    name: 'Bold & Modern',
    canvasSize: 1200,
    backgroundColor: '#f8f9fa',
    imagefit: 'contain',
    imagePadding: 5,
    elements: [
      {
        id: 'bottom_bar',
        type: 'shape',
        x: 0, y: 80,
        width: 100, height: 20,
        visible: true,
        backgroundColor: '#1a1a1a',
        textColor: '#FFFFFF',
        fontSize: 4,
        fontWeight: '400',
        borderRadius: 0,
        opacity: 0.9,
        shape: 'rectangle',
      },
      {
        id: 'price_tag',
        type: 'price',
        x: 5, y: 84,
        width: 50, height: 12,
        visible: true,
        backgroundColor: 'transparent',
        textColor: '#FFFFFF',
        fontSize: 6,
        fontWeight: '800',
        borderRadius: 0,
        opacity: 1,
        content: '€{{price}}',
      },
      {
        id: 'sale_badge',
        type: 'sale_badge',
        x: 60, y: 84,
        width: 35, height: 12,
        visible: true,
        backgroundColor: '#e53e3e',
        textColor: '#FFFFFF',
        fontSize: 4.5,
        fontWeight: '800',
        borderRadius: 6,
        opacity: 1,
        content: 'SALE -{{discount}}%',
      },
    ],
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  elegant: {
    id: 'preset_elegant',
    name: 'Elegant & Luxe',
    canvasSize: 1200,
    backgroundColor: '#f5f0eb',
    imagefit: 'contain',
    imagePadding: 10,
    elements: [
      {
        id: 'price_tag',
        type: 'price',
        x: 5, y: 5,
        width: 35, height: 10,
        visible: true,
        backgroundColor: 'rgba(255,255,255,0.95)',
        textColor: '#1a1a1a',
        fontSize: 5,
        fontWeight: '600',
        borderRadius: 4,
        opacity: 1,
        content: '€{{price}}',
        shadow: true,
        shadowColor: 'rgba(0,0,0,0.08)',
        shadowBlur: 12,
      },
      {
        id: 'sale_badge',
        type: 'sale_badge',
        x: 70, y: 5,
        width: 25, height: 8,
        visible: true,
        backgroundColor: '#b8860b',
        textColor: '#FFFFFF',
        fontSize: 3.5,
        fontWeight: '700',
        borderRadius: 4,
        opacity: 1,
        content: '-{{discount}}%',
      },
      {
        id: 'brand_text',
        type: 'text',
        x: 5, y: 90,
        width: 30, height: 6,
        visible: true,
        backgroundColor: 'transparent',
        textColor: 'rgba(0,0,0,0.4)',
        fontSize: 3,
        fontWeight: '600',
        borderRadius: 0,
        opacity: 1,
        content: 'Wasplek',
      },
    ],
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  sale: {
    id: 'preset_sale',
    name: 'Mega Sale',
    canvasSize: 1200,
    backgroundColor: '#fff5f5',
    imagefit: 'contain',
    imagePadding: 8,
    elements: [
      {
        id: 'sale_banner',
        type: 'shape',
        x: 0, y: 0,
        width: 100, height: 12,
        visible: true,
        backgroundColor: '#e53e3e',
        textColor: '#FFFFFF',
        fontSize: 4,
        fontWeight: '400',
        borderRadius: 0,
        opacity: 1,
        shape: 'rectangle',
      },
      {
        id: 'sale_text',
        type: 'text',
        x: 5, y: 1.5,
        width: 90, height: 9,
        visible: true,
        backgroundColor: 'transparent',
        textColor: '#FFFFFF',
        fontSize: 5,
        fontWeight: '900',
        borderRadius: 0,
        opacity: 1,
        content: '🔥 SALE',
      },
      {
        id: 'price_tag',
        type: 'price',
        x: 4, y: 82,
        width: 45, height: 14,
        visible: true,
        backgroundColor: '#1a1a1a',
        textColor: '#FFFFFF',
        fontSize: 6,
        fontWeight: '800',
        borderRadius: 10,
        opacity: 1,
        content: '€{{sale_price}}',
        shadow: true,
        shadowColor: 'rgba(0,0,0,0.3)',
        shadowBlur: 12,
      },
      {
        id: 'old_price',
        type: 'text',
        x: 52, y: 85,
        width: 25, height: 8,
        visible: true,
        backgroundColor: 'transparent',
        textColor: '#999999',
        fontSize: 3.5,
        fontWeight: '500',
        borderRadius: 0,
        opacity: 1,
        content: '€{{price}}',
      },
      {
        id: 'sale_badge',
        type: 'sale_badge',
        x: 78, y: 84,
        width: 18, height: 10,
        visible: true,
        backgroundColor: '#e53e3e',
        textColor: '#FFFFFF',
        fontSize: 4,
        fontWeight: '900',
        borderRadius: 50,
        opacity: 1,
        content: '-{{discount}}%',
      },
    ],
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
};

// ============================================================
// Redis keys
// ============================================================
const FEED_OVERRIDE_PREFIX = 'feed_override:';
const FEED_SETTINGS_KEY = 'feed:settings';
const DESIGN_TEMPLATE_KEY = 'feed:design_template';

// ============================================================
// Default settings
// ============================================================
export const DEFAULT_FEED_SETTINGS: FeedSettings = {
  globalDiscountPercent: 0,
  useCompareAtPrice: true,
  squareImageSize: 1200,
  squareImageBgColor: '#FFFFFF',
  feedTitle: 'Wasplek - Wasmachinekasten',
  feedDescription: 'Wasmachinekasten voor wasmachine en droger: naast elkaar, gestapeld of los. Met 10 jaar garantie.',
  updatedAt: new Date().toISOString(),
};

// ============================================================
// Feed Override CRUD
// ============================================================

export async function getFeedOverride(productId: string): Promise<FeedOverride | null> {
  return kvGet<FeedOverride>(`${FEED_OVERRIDE_PREFIX}${productId}`);
}

export async function getAllFeedOverrides(): Promise<FeedOverride[]> {
  const keys = await kvKeys(`${FEED_OVERRIDE_PREFIX}*`);
  const overrides: FeedOverride[] = [];
  for (const key of keys) {
    const override = await kvGet<FeedOverride>(key);
    if (override) overrides.push(override);
  }
  return overrides;
}

export async function saveFeedOverride(override: FeedOverride): Promise<FeedOverride> {
  override.updatedAt = new Date().toISOString();
  await kvSet(`${FEED_OVERRIDE_PREFIX}${override.productId}`, override);
  return override;
}

export async function deleteFeedOverride(productId: string): Promise<boolean> {
  await kvDel(`${FEED_OVERRIDE_PREFIX}${productId}`);
  return true;
}

// ============================================================
// Feed Settings CRUD
// ============================================================

export async function getFeedSettings(): Promise<FeedSettings> {
  const settings = await kvGet<FeedSettings>(FEED_SETTINGS_KEY);
  return settings || { ...DEFAULT_FEED_SETTINGS };
}

export async function saveFeedSettings(settings: FeedSettings): Promise<FeedSettings> {
  settings.updatedAt = new Date().toISOString();
  await kvSet(FEED_SETTINGS_KEY, settings);
  return settings;
}

// ============================================================
// Helper: calculate feed prices for a product
// ============================================================
export function calculateFeedPrices(
  basePrice: number,
  compareAtPrice: number | null | undefined,
  override: FeedOverride | null,
  settings: FeedSettings
): { price: number; salePrice: number | null } {
  // Start with the base price
  let price = basePrice;
  let salePrice: number | null = null;

  // If there's a custom price override, use that
  if (override?.customPrice != null) {
    price = override.customPrice;
  }

  // If there's a custom sale price, use that
  if (override?.customSalePrice != null) {
    salePrice = override.customSalePrice;
  }
  // Otherwise, calculate sale price from compareAtPrice or global discount
  else if (settings.useCompareAtPrice && compareAtPrice && compareAtPrice > price) {
    // compareAtPrice is the "was" price, current price is the sale price
    salePrice = price;
    price = compareAtPrice;
  } else if (settings.globalDiscountPercent > 0) {
    // Apply global discount as sale price
    salePrice = Math.round(price * (1 - settings.globalDiscountPercent / 100) * 100) / 100;
  }

  return { price, salePrice };
}

// ============================================================
// Design Template CRUD
// ============================================================

export async function getDesignTemplate(): Promise<DesignTemplate | null> {
  return kvGet<DesignTemplate>(DESIGN_TEMPLATE_KEY);
}

export async function saveDesignTemplate(template: DesignTemplate): Promise<DesignTemplate> {
  template.updatedAt = new Date().toISOString();
  await kvSet(DESIGN_TEMPLATE_KEY, template);
  return template;
}

// ============================================================
// Pre-rendered feed image storage
// ============================================================
const RENDERED_IMAGE_PREFIX = 'rendered_img:';
const RENDERED_MAP_KEY = 'feed:rendered_map';

/** Save a pre-rendered JPEG as base64 in Redis */
export async function saveRenderedImage(variantKey: string, jpegBase64: string): Promise<void> {
  await kvSet(`${RENDERED_IMAGE_PREFIX}${variantKey}`, jpegBase64);
}

/** Get a pre-rendered JPEG from Redis (returns base64 string) */
export async function getRenderedImage(variantKey: string): Promise<string | null> {
  return kvGet<string>(`${RENDERED_IMAGE_PREFIX}${variantKey}`);
}

/** Save the map of variantKey → rendered image URL */
export async function saveRenderedMap(map: Record<string, string>): Promise<void> {
  await kvSet(RENDERED_MAP_KEY, map);
}

/** Get the map of variantKey → rendered image URL */
export async function getRenderedMap(): Promise<Record<string, string> | null> {
  return kvGet<Record<string, string>>(RENDERED_MAP_KEY);
}

