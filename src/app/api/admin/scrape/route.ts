import { NextRequest, NextResponse } from 'next/server';
import {
  StoredProduct,
  StoredProductVariant,
  StoredProductImage,
  StoredAddOn,
  StoredCollection,
  saveProducts,
  saveCollection,
  deleteAllProducts,
  generateProductId,
} from '@/lib/productStore';
import { kvSetBatch } from '@/lib/redis';
import { revalidateStorefront } from '@/lib/storefrontCache';

// ============================================================
// Shopify Storefront API config (used only for scraping)
// ============================================================
const SHOPIFY_DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || 'shaa16-zi.myshopify.com';
const SHOPIFY_TOKEN = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN || '';

// Simple admin protection – set ADMIN_SECRET in .env.local
const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

// ============================================================
// GraphQL queries – fetch EVERYTHING from Shopify
// ============================================================

const SCRAPE_ALL_PRODUCTS_QUERY = `
  query scrapeAllProducts($first: Int!, $after: String) {
    products(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          title
          handle
          description
          descriptionHtml
          productType
          vendor
          tags
          createdAt
          updatedAt
          seo {
            title
            description
          }
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
            maxVariantPrice {
              amount
              currencyCode
            }
          }
          compareAtPriceRange {
            minVariantPrice {
              amount
              currencyCode
            }
          }
          images(first: 20) {
            edges {
              node {
                url
                altText
                width
                height
              }
            }
          }
          media(first: 10) {
            edges {
              node {
                __typename
                ... on Video {
                  sources { url mimeType }
                  previewImage { url }
                }
                ... on ExternalVideo {
                  host
                  embeddedUrl
                  previewImage { url }
                }
              }
            }
          }
          options {
            id
            name
            values
          }
          variants(first: 100) {
            edges {
              node {
                id
                title
                sku
                weight
                weightUnit
                availableForSale
                price {
                  amount
                  currencyCode
                }
                compareAtPrice {
                  amount
                  currencyCode
                }
                selectedOptions {
                  name
                  value
                }
                image {
                  url
                  altText
                  width
                  height
                }
              }
            }
          }
          metafield(namespace: "custom", key: "desk_one") {
            value
          }
          seatproMetafield: metafield(namespace: "custom", key: "seatpro") {
            value
          }
          addOnsMetafield: metafield(namespace: "custom", key: "add_ons") {
            value
            references(first: 20) {
              edges {
                node {
                  ... on Product {
                    id
                    title
                    handle
                    description
                    priceRange {
                      minVariantPrice {
                        amount
                        currencyCode
                      }
                    }
                    compareAtPriceRange {
                      minVariantPrice {
                        amount
                        currencyCode
                      }
                    }
                    images(first: 1) {
                      edges {
                        node {
                          url
                          altText
                        }
                      }
                    }
                  }
                }
              }
            }
          }
          metafields(identifiers: [
            {namespace: "custom", key: "specifications"},
            {namespace: "custom", key: "dimensions"},
            {namespace: "custom", key: "materials"},
            {namespace: "custom", key: "warranty"},
            {namespace: "custom", key: "care_instructions"},
            {namespace: "custom", key: "features"}
          ]) {
            key
            value
            type
          }
        }
      }
    }
  }
`;

const SCRAPE_ALL_COLLECTIONS_QUERY = `
  query scrapeAllCollections($first: Int!, $after: String) {
    collections(first: $first, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          title
          handle
          description
          products(first: 50) {
            edges {
              node {
                id
                handle
              }
            }
          }
        }
      }
    }
  }
`;

// ============================================================
// Helper: fetch paginated data from Shopify
// ============================================================

async function shopifyGraphQL(query: string, variables: Record<string, unknown>) {
  const response = await fetch(`https://${SHOPIFY_DOMAIN}/api/2024-01/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': SHOPIFY_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Shopify API error ${response.status}: ${text}`);
  }

  const data = await response.json();
  if (data.errors) {
    throw new Error(`Shopify GraphQL errors: ${JSON.stringify(data.errors)}`);
  }

  return data.data;
}

// ============================================================
// Transform Shopify product → StoredProduct
// ============================================================

function transformShopifyProduct(node: any): StoredProduct {
  const now = new Date().toISOString();

  // Images
  const images: StoredProductImage[] = (node.images?.edges || []).map((e: any) => ({
    url: e.node.url,
    altText: e.node.altText || undefined,
    width: e.node.width || undefined,
    height: e.node.height || undefined,
  }));

  // Video
  const mediaEdges = node.media?.edges || [];
  const videoEdge = mediaEdges.find((m: any) => m.node.__typename === 'Video');
  const externalEdge = mediaEdges.find((m: any) => m.node.__typename === 'ExternalVideo');
  const videoUrl = videoEdge?.node?.sources?.[0]?.url || externalEdge?.node?.embeddedUrl || undefined;
  const videoPoster = videoEdge?.node?.previewImage?.url || externalEdge?.node?.previewImage?.url || undefined;

  // Variants
  const variants: StoredProductVariant[] = (node.variants?.edges || []).map((ve: any) => ({
    id: ve.node.id,
    title: ve.node.title,
    price: parseFloat(ve.node.price?.amount || '0'),
    compareAtPrice: ve.node.compareAtPrice ? parseFloat(ve.node.compareAtPrice.amount) : null,
    available: !!ve.node.availableForSale,
    sku: ve.node.sku || undefined,
    weight: ve.node.weight || undefined,
    weightUnit: ve.node.weightUnit || undefined,
    selectedOptions: ve.node.selectedOptions || [],
    image: ve.node.image ? {
      url: ve.node.image.url,
      altText: ve.node.image.altText || undefined,
      width: ve.node.image.width || undefined,
      height: ve.node.image.height || undefined,
    } : null,
  }));

  // Options
  const options = (node.options || []).map((o: any) => ({
    name: o.name,
    values: o.values,
  }));

  // Add-ons
  let addOns: StoredAddOn[] | undefined;
  if (node.addOnsMetafield?.references?.edges?.length > 0) {
    addOns = node.addOnsMetafield.references.edges.map((refEdge: any, index: number) => {
      const p = refEdge.node;
      const price = parseFloat(p.priceRange?.minVariantPrice?.amount || '0');
      const compareAtPrice = p.compareAtPriceRange?.minVariantPrice?.amount
        ? parseFloat(p.compareAtPriceRange.minVariantPrice.amount)
        : null;
      const ratings = [0, 0, 0, 0, 0];
      return {
        id: p.id,
        name: p.title,
        price,
        compareAtPrice,
        image: p.images?.edges?.[0]?.node?.url || '/placeholder.jpg',
        handle: p.handle,
        description: p.description,
        rating: ratings[index] || 0,
        discount: compareAtPrice && compareAtPrice > price
          ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
          : null,
      };
    });
  }

  // Metafields
  const metafields: Record<string, { value: string; type: string }> = {};
  if (node.metafields) {
    for (const field of node.metafields) {
      if (field && field.key && field.value) {
        metafields[field.key] = { value: field.value, type: field.type };
      }
    }
  }

  // Price
  const price = parseFloat(node.priceRange?.minVariantPrice?.amount || '0');
  const compareAtPrice = node.compareAtPriceRange?.minVariantPrice?.amount
    ? parseFloat(node.compareAtPriceRange.minVariantPrice.amount)
    : null;
  const currency = node.priceRange?.minVariantPrice?.currencyCode || 'EUR';

  // Generate a clean ID from Shopify GID
  const cleanId = node.id.replace('gid://shopify/Product/', 'shopify_');

  const product: StoredProduct = {
    id: cleanId,
    handle: node.handle,
    name: node.title,
    description: node.description || '',
    descriptionHtml: node.descriptionHtml || undefined,
    price,
    compareAtPrice,
    currency,
    category: node.productType || 'Uncategorized',
    productType: node.productType || undefined,
    vendor: node.vendor || undefined,
    tags: node.tags || [],
    image: images[0]?.url || '/placeholder.jpg',
    images,
    videoUrl,
    videoPoster,
    stock: variants.reduce((total, v) => total + (v.available ? 10 : 0), 0),
    rating: 0,
    reviews: 0,
    variants,
    options,
    // Use metafield but also verify handle — DeskPro should NOT get isDeskOne even if metafield is set
    isDeskOne: node.metafield?.value === 'true' && !node.handle?.toLowerCase().includes('deskpro'),
    isSeatPro: node.seatproMetafield?.value === 'true',
    addOns: addOns && addOns.length > 0 ? addOns : undefined,
    seo: node.seo || undefined,
    metafields: Object.keys(metafields).length > 0 ? metafields : undefined,
    createdAt: node.createdAt || now,
    updatedAt: now,
    source: 'shopify_import',
    shopifyId: node.id,
  };

  return product;
}

// ============================================================
// POST /api/admin/scrape — Scrape ALL products & collections
// ============================================================

export async function POST(request: NextRequest) {
  try {
    // Auth check
    const body = await request.json().catch(() => ({}));
    const secret = body.secret || request.headers.get('x-admin-secret');
    
    if (!ADMIN_SECRET || secret !== ADMIN_SECRET) {
      return NextResponse.json({ error: 'Unauthorized — provide valid admin secret' }, { status: 401 });
    }

    const replaceExisting = body.replaceExisting !== false; // Default: replace
    
    console.log('🔄 Starting Shopify product scrape...');
    console.log(`   Domain: ${SHOPIFY_DOMAIN}`);
    console.log(`   Replace existing: ${replaceExisting}`);

    // ---- Step 1: Scrape ALL products with pagination ----
    const allShopifyProducts: any[] = [];
    let hasNextPage = true;
    let cursor: string | null = null;
    let page = 0;

    while (hasNextPage) {
      page++;
      console.log(`📦 Fetching product page ${page}...`);
      
      const variables: Record<string, unknown> = { first: 50 };
      if (cursor) variables.after = cursor;

      const data = await shopifyGraphQL(SCRAPE_ALL_PRODUCTS_QUERY, variables);
      const edges = data.products?.edges || [];
      
      allShopifyProducts.push(...edges.map((e: any) => e.node));
      
      hasNextPage = data.products?.pageInfo?.hasNextPage || false;
      cursor = data.products?.pageInfo?.endCursor || null;
    }

    console.log(`✅ Scraped ${allShopifyProducts.length} products from Shopify`);

    // ---- Step 2: Transform to StoredProduct ----
    const storedProducts: StoredProduct[] = allShopifyProducts.map(transformShopifyProduct);

    // ---- Step 3: Scrape collections ----
    const allCollections: any[] = [];
    hasNextPage = true;
    cursor = null;
    page = 0;

    while (hasNextPage) {
      page++;
      console.log(`📁 Fetching collection page ${page}...`);
      
      const variables: Record<string, unknown> = { first: 50 };
      if (cursor) variables.after = cursor;

      const data = await shopifyGraphQL(SCRAPE_ALL_COLLECTIONS_QUERY, variables);
      const edges = data.collections?.edges || [];
      
      allCollections.push(...edges.map((e: any) => e.node));
      
      hasNextPage = data.collections?.pageInfo?.hasNextPage || false;
      cursor = data.collections?.pageInfo?.endCursor || null;
    }

    console.log(`✅ Scraped ${allCollections.length} collections from Shopify`);

    // ---- Step 4: Optionally clear existing data ----
    let deletedCount = 0;
    if (replaceExisting) {
      deletedCount = await deleteAllProducts();
      console.log(`🗑️ Deleted ${deletedCount} existing products`);
    }

    // ---- Step 5: Save products to KV store ----
    const savedCount = await saveProducts(storedProducts);
    revalidateStorefront('producten opnieuw geïmporteerd');
    console.log(`💾 Saved ${savedCount} products to store`);

    // ---- Step 6: Save collections (batch) ----
    const now = new Date().toISOString();
    const storedCollections: StoredCollection[] = allCollections.map((col: any) => {
      const cleanId = col.id.replace('gid://shopify/Collection/', 'col_');
      const productIds = (col.products?.edges || []).map((e: any) => {
        return e.node.id.replace('gid://shopify/Product/', 'shopify_');
      });
      
      return {
        id: cleanId,
        handle: col.handle,
        title: col.title,
        description: col.description || '',
        productIds,
        createdAt: now,
        updatedAt: now,
      };
    });

    // Save all collections in one pipeline
    if (storedCollections.length > 0) {
      const colEntries = storedCollections.map(c => ({
        key: `collection:${c.id}`,
        value: c,
      }));
      // Also save the collections list
      colEntries.push({ key: 'collections:all', value: storedCollections as any });
      await kvSetBatch(colEntries);
    }

    console.log(`💾 Saved ${storedCollections.length} collections to store`);

    // ---- Step 7: Return summary ----
    return NextResponse.json({
      success: true,
      message: `Scrape voltooid! ${savedCount} producten en ${storedCollections.length} collecties geïmporteerd.`,
      summary: {
        productsScraped: allShopifyProducts.length,
        productsSaved: savedCount,
        productsDeleted: deletedCount,
        collectionsScraped: allCollections.length,
        collectionsSaved: storedCollections.length,
      },
      products: storedProducts.map(p => ({
        id: p.id,
        name: p.name,
        handle: p.handle,
        price: p.price,
        variants: p.variants.length,
        images: p.images.length,
        hasVideo: !!p.videoUrl,
        hasAddOns: !!(p.addOns && p.addOns.length > 0),
      })),
      collections: storedCollections.map(c => ({
        id: c.id,
        title: c.title,
        handle: c.handle,
        productCount: c.productIds.length,
      })),
    });

  } catch (error) {
    console.error('❌ Scrape error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

// GET /api/admin/scrape — Return scrape status/info
export async function GET(request: NextRequest) {
  const secret = request.headers.get('x-admin-secret') || request.nextUrl.searchParams.get('secret');
  
  if (!ADMIN_SECRET || secret !== ADMIN_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    message: 'Shopify Scrape Tool',
    usage: 'POST met { "secret": "...", "replaceExisting": true } om alle producten te scrapen van Shopify en op te slaan.',
    shopifyDomain: SHOPIFY_DOMAIN,
    note: 'Dit haalt ALLE producten, varianten, afbeeldingen, video\'s, collecties en metafields op.',
  });
}

