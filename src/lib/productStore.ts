import { kvGet, kvSet, kvDel, kvKeys, kvSetBatch, kvDelBatch, getRedis } from './redis';
import { getKast, getKasten, metCatalogus } from './kastenCatalogus';
import type { KastInfo } from '@/types';
import { applyStock, withoutSoldOutAddOns, StockUsage } from './stock';
import { getStockLeft } from './stockLedger';

// Zonder Redis (lokaal draaien) is er geen opslag: dan is het assortiment
// precies de catalogus met kasten.
function isLocalNoRedis(): boolean {
  return !getRedis();
}

// ============================================================
// Product data types for our own backend (Shopify-independent)
// ============================================================

export interface StoredProductImage {
  url: string;
  altText?: string;
  width?: number;
  height?: number;
}

export interface StoredProductVariant {
  id: string;
  title: string;
  price: number;
  compareAtPrice?: number | null;
  available: boolean;
  /** Aantal dat nog leverbaar is; alleen gevuld bij producten met getelde voorraad. */
  quantityAvailable?: number;
  sku?: string;
  weight?: number;
  weightUnit?: string;
  selectedOptions?: { name: string; value: string }[];
  /** De foto's van deze uitvoering, als volgnummers in `images` (alleen bij kasten). */
  fotos?: number[];
  image?: StoredProductImage | null;
}

export interface StoredProductOption {
  name: string;
  values: string[];
}

export interface StoredAddOn {
  id: string;
  name: string;
  price: number;
  compareAtPrice?: number | null;
  image: string;
  handle?: string;
  description?: string;
  rating: number;
  discount?: number | null;
}

export interface StoredProduct {
  id: string;                     // Unique product ID (generated or from Shopify)
  handle: string;                 // URL-friendly slug
  name: string;
  description: string;
  descriptionHtml?: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  category: string;
  productType?: string;
  vendor?: string;
  tags: string[];
  image: string;                  // Primary image URL
  images: StoredProductImage[];
  videoUrl?: string;
  videoPoster?: string;
  stock: number;
  rating: number;
  reviews: number;
  variants: StoredProductVariant[];
  options: StoredProductOption[];
  isDeskOne?: boolean;
  isSeatPro?: boolean;
  addOns?: StoredAddOn[];
  /** Serie, maten en kenmerken; alleen bij wasmachinekasten. */
  kast?: KastInfo;
  seo?: {
    title?: string;
    description?: string;
  };
  metafields?: Record<string, { value: string; type: string }>;
  // Timestamps
  createdAt: string;
  updatedAt: string;
  // Source tracking
  source: 'shopify_import' | 'manual';
  shopifyId?: string;             // Original Shopify GID (for reference)
}

// ============================================================
// Key structure in Redis
// ============================================================
const PRODUCT_PREFIX = 'product:';
const PRODUCT_LIST_KEY = 'products:all';
const COLLECTION_PREFIX = 'collection:';
const COLLECTION_LIST_KEY = 'collections:all';

export interface StoredCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  productIds: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Product CRUD operations
// ============================================================

// ------------------------------------------------------------
// Rauwe gegevens, precies zoals ze zijn opgeslagen. Het adminpaneel werkt
// hiermee: wat daar wordt opgeslagen mag geen berekende voorraad bevatten.
// ------------------------------------------------------------

export async function getAllProductsRaw(): Promise<StoredProduct[]> {
  // Het assortiment is de catalogus met kasten (src/data/kasten.json), met
  // daaroverheen wat er in de opslag staat.
  if (isLocalNoRedis()) {
    return getKasten();
  }
  return metCatalogus(await getStoredProducts());
}

/** Alleen wat er werkelijk in de opslag staat, zonder de catalogus. */
async function getStoredProducts(): Promise<StoredProduct[]> {
  // Try to get the full list from cache
  const cached = await kvGet<StoredProduct[]>(PRODUCT_LIST_KEY);
  if (cached && Array.isArray(cached)) return cached;
  
  // Fallback: reconstruct from individual keys
  const keys = await kvKeys(`${PRODUCT_PREFIX}*`);
  const products: StoredProduct[] = [];
  
  for (const key of keys) {
    const product = await kvGet<StoredProduct>(key);
    if (product) products.push(product);
  }
  
  // Cache the list (rauwe data, de voorraad wordt bij uitlezen toegepast)
  if (products.length > 0) {
    await kvSet(PRODUCT_LIST_KEY, products);
  }
  
  return products;
}

export async function getProductByIdRaw(id: string): Promise<StoredProduct | null> {
  if (isLocalNoRedis()) {
    return getKast(id);
  }
  return (await kvGet<StoredProduct>(`${PRODUCT_PREFIX}${id}`)) ?? getKast(id);
}

export async function getProductByHandleRaw(handle: string): Promise<StoredProduct | null> {
  const products = await getAllProductsRaw();
  return products.find(p => p.handle === handle) || null;
}

// ------------------------------------------------------------
// Voor de winkel: dezelfde gegevens met de voorraad erop toegepast. Per
// variant leverbaar ja/nee, en extra's die zelf op zijn verdwijnen bij de
// andere producten. De voorraad wordt tegelijk met de producten opgehaald.
// ------------------------------------------------------------

/** Producten waar de winkel geen extra's ("voeg toe") bij aanbiedt: de SeatPro. */
function showsNoAddOns(product: StoredProduct): boolean {
  return !!product.isSeatPro || /seatpro|seat-pro/.test(`${product.handle || ''} ${product.name || ''}`.toLowerCase());
}

function withStock(products: StoredProduct[], left: StockUsage): StoredProduct[] {
  const stocked = products.map(product => applyStock(product, left));
  return stocked.map(product =>
    showsNoAddOns(product) ? { ...product, addOns: undefined } : withoutSoldOutAddOns(product, stocked)
  );
}

export async function getAllProducts(): Promise<StoredProduct[]> {
  const [products, left] = await Promise.all([getAllProductsRaw(), getStockLeft()]);
  return withStock(products, left);
}

export async function getProductById(id: string): Promise<StoredProduct | null> {
  const [product, left] = await Promise.all([getProductByIdRaw(id), getStockLeft()]);
  return product ? withStock([product], left)[0] : null;
}

export async function getProductByHandle(handle: string): Promise<StoredProduct | null> {
  const products = await getAllProducts();
  return products.find(p => p.handle === handle) || null;
}

export async function saveProduct(product: StoredProduct): Promise<StoredProduct> {
  product.updatedAt = new Date().toISOString();
  
  // Save individual product
  await kvSet(`${PRODUCT_PREFIX}${product.id}`, product);
  
  // Invalidate the list cache so it gets rebuilt
  await invalidateProductListCache();
  
  return product;
}

export async function saveProducts(products: StoredProduct[]): Promise<number> {
  const now = new Date().toISOString();
  
  // Batch save all products in one pipeline
  const entries = products.map(product => {
    product.updatedAt = now;
    return { key: `${PRODUCT_PREFIX}${product.id}`, value: product };
  });
  
  await kvSetBatch(entries);
  
  // Also update the list cache in the same go
  await kvSet(PRODUCT_LIST_KEY, products);
  
  return products.length;
}

export async function deleteProduct(id: string): Promise<boolean> {
  await kvDel(`${PRODUCT_PREFIX}${id}`);
  await invalidateProductListCache();
  return true;
}

export async function deleteAllProducts(): Promise<number> {
  const keys = await kvKeys(`${PRODUCT_PREFIX}*`);
  
  if (keys.length > 0) {
    // Batch delete all product keys in one pipeline
    await kvDelBatch([...keys, PRODUCT_LIST_KEY]);
  } else {
    await kvDel(PRODUCT_LIST_KEY);
  }
  
  return keys.length;
}

// ============================================================
// Collection CRUD operations
// ============================================================

export async function getAllCollections(): Promise<StoredCollection[]> {
  const cached = await kvGet<StoredCollection[]>(COLLECTION_LIST_KEY);
  if (cached && Array.isArray(cached)) return cached;
  
  const keys = await kvKeys(`${COLLECTION_PREFIX}*`);
  const collections: StoredCollection[] = [];
  
  for (const key of keys) {
    const collection = await kvGet<StoredCollection>(key);
    if (collection) collections.push(collection);
  }
  
  if (collections.length > 0) {
    await kvSet(COLLECTION_LIST_KEY, collections);
  }
  
  return collections;
}

export async function getCollectionByHandle(handle: string): Promise<StoredCollection | null> {
  const collections = await getAllCollections();
  return collections.find(c => c.handle === handle) || null;
}

export async function saveCollection(collection: StoredCollection): Promise<StoredCollection> {
  collection.updatedAt = new Date().toISOString();
  await kvSet(`${COLLECTION_PREFIX}${collection.id}`, collection);
  await kvDel(COLLECTION_LIST_KEY); // Invalidate cache
  return collection;
}

export async function getProductsForCollection(handle: string): Promise<StoredProduct[]> {
  const collection = await getCollectionByHandle(handle);
  if (!collection) return [];
  
  const products: StoredProduct[] = [];
  for (const productId of collection.productIds) {
    const product = await getProductByIdRaw(productId);
    if (product) products.push(product);
  }
  
  return withStock(products, await getStockLeft());
}

// ============================================================
// Cache management
// ============================================================

async function invalidateProductListCache(): Promise<void> {
  await kvDel(PRODUCT_LIST_KEY);
}

async function rebuildProductListCache(): Promise<StoredProduct[]> {
  const keys = await kvKeys(`${PRODUCT_PREFIX}*`);
  const products: StoredProduct[] = [];
  
  for (const key of keys) {
    const product = await kvGet<StoredProduct>(key);
    if (product) products.push(product);
  }
  
  await kvSet(PRODUCT_LIST_KEY, products);
  return products;
}

// ============================================================
// Utility: generate a simple unique ID
// ============================================================

export function generateProductId(): string {
  return `prod_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

