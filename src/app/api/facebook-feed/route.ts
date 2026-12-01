import { SITE } from '@/lib/site';
import { NextRequest, NextResponse } from 'next/server';
import { getAllProducts, StoredProduct } from '@/lib/productStore';
import { getAllFeedOverrides, getFeedSettings, getRenderedMap, calculateFeedPrices, FeedOverride } from '@/lib/feedStore';

/**
 * Map image URL to a square version via the /api/feed-image endpoint
 */
/**
 * Build feed image URL with design template overlays
 */
function makeDesignImageUrl(
  originalUrl: string,
  baseUrl: string,
  size: number,
  bgColor: string,
  price: number,
  salePrice: number | null,
  hasTemplate: boolean,
): string {
  if (!originalUrl) return '';
  let absoluteUrl = originalUrl;
  if (!absoluteUrl.startsWith('http')) {
    absoluteUrl = `${baseUrl}${absoluteUrl.startsWith('/') ? '' : '/'}${absoluteUrl}`;
  }
  let url = `${baseUrl}/api/feed-image?url=${encodeURIComponent(absoluteUrl)}&size=${size}&bg=${bgColor.replace('#', '')}`;
  
  // Add design template overlay with pricing data
  if (hasTemplate) {
    url += `&template=1&price=${price.toFixed(0)}`;
    if (salePrice) {
      url += `&sale_price=${salePrice.toFixed(0)}`;
      const discount = Math.round(((price - salePrice) / price) * 100);
      url += `&discount=${discount}`;
    }
  }
  
  return url;
}

/**
 * Map Shopify CDN image URLs to local URLs on our own site (same logic as Google feed)
 */
function mapImageToLocal(url: string, product: StoredProduct, baseUrl: string): string {
  if (!url) return '';
  const handle = (product.handle || '').toLowerCase();
  const isDeskOne = handle.includes('deskone') || handle.includes('desk-one') || product.isDeskOne;
  const isDeskPro = handle.includes('deskpro') || handle.includes('desk-pro');

  try {
    const filename = url.split('/').pop()?.split('?')[0];
    if (!filename) return url;

    if (isDeskOne) {
      const jpgFilename = filename.replace('.webp', '.jpg');
      return `${baseUrl}/deskone/${jpgFilename}`;
    }
    if (isDeskPro) {
      const jpgFilename = filename.replace('.webp', '.jpg').replace('.png', '.jpg');
      return `${baseUrl}/deskone/Photoroom-2/${jpgFilename}`;
    }
  } catch {
    // fallback to original
  }
  if (url.startsWith('http')) return url;
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

/**
 * Map DeskOne variant title to local image: "Black / Walnoot / 140x70 cm" → "/deskone/variant_Black_Walnoot_140x70_cm.jpg"
 */
function mapVariantToLocal(variant: { title?: string; selectedOptions?: { name: string; value: string }[] }, product: StoredProduct, baseUrl: string): string | null {
  const handle = (product.handle || '').toLowerCase();
  const isDeskOne = (product.isDeskOne || handle.includes('deskone') || handle.includes('desk-one'))
    && !handle.includes('deskpro') && !handle.includes('desk-pro');
  if (!isDeskOne) return null;
  const title = variant.title;
  if (!title || title === 'Default Title') return null;
  const filename = `variant_${title.replace(/ \/ /g, '_').replace(/ /g, '_')}.jpg`;
  return `${baseUrl}/deskone/${filename}`;
}

/**
 * Get Facebook product category based on product type
 */
function getFacebookProductCategory(product: StoredProduct): string {
  const name = product.name.toLowerCase();
  const type = (product.productType || '').toLowerCase();

  if (type.includes('bureau') || type.includes('desk') || name.includes('bureau') || name.includes('desk')) {
    return 'Furniture > Office Furniture > Desks';
  }
  if (type.includes('stoel') || type.includes('chair') || name.includes('stoel') || name.includes('chair')) {
    return 'Furniture > Chairs';
  }
  if (type.includes('monitor') || type.includes('arm') || name.includes('monitor') || name.includes('arm')) {
    return 'Electronics > Computers & Tablets > Computer Accessories';
  }
  return 'Furniture > Office Furniture';
}

/**
 * GET /api/facebook-feed
 * 
 * Generates an XML product feed optimized for Facebook Commerce Manager / Meta Catalog.
 * - Square images (via /api/feed-image)
 * - Sale prices (from compareAtPrice or global discount)
 * - Feed overrides from the admin editor
 */
export async function GET(request: NextRequest) {
  try {
    console.log('Starting Facebook Commerce feed generation...');

    const [products, overrides, settings, renderedMap] = await Promise.all([
      getAllProducts(),
      getAllFeedOverrides(),
      getFeedSettings(),
      getRenderedMap(),
    ]);

    console.log(`Fetched ${products.length} products, ${overrides.length} overrides, ${renderedMap ? Object.keys(renderedMap).length : 0} rendered images`);

    // Build a lookup map for overrides
    const overrideMap = new Map<string, FeedOverride>();
    overrides.forEach(o => overrideMap.set(o.productId, o));

    const baseUrl = SITE.url;
    const brandName = 'Wasplek';
    const bgColor = settings.squareImageBgColor.replace('#', '');
    const imgSize = settings.squareImageSize;

    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(settings.feedTitle)}</title>
    <link>${baseUrl}</link>
    <description>${escapeXml(settings.feedDescription)}</description>`;

    products.forEach(product => {
      const productOverride = overrideMap.get(product.id);

      // Skip excluded products
      if (productOverride?.excludeFromFeed) return;

      const itemGroupId = product.id;
      const fbCategory = productOverride?.fbProductCategory || getFacebookProductCategory(product);

      // Find size option values for price adjustment (+€40 per size step)
      const sizeOptionDef = product.options?.find(o => {
        const n = o.name.toLowerCase();
        return n.includes('grootte') || n.includes('size') || n.includes('maat');
      });
      const sizeValues = sizeOptionDef?.values || [];

      if (product.variants && product.variants.length > 0) {
        // Detect DeskOne / DeskPro voor vaste startprijzen + SEO-titels
        const handleLower = (product.handle || '').toLowerCase();
        const nameLower = (product.name || '').toLowerCase();
        const isDeskProProduct = handleLower.includes('deskpro') || handleLower.includes('desk-pro') || nameLower.includes('deskpro');
        const isDeskOneProduct = (product.isDeskOne || handleLower.includes('deskone') || handleLower.includes('desk-one') || nameLower.includes('deskone')) && !isDeskProProduct;
        const isSeatProProduct = product.isSeatPro || handleLower.includes('seatpro') || nameLower.includes('seatpro');

        // Vaste startprijzen voor DeskOne (€179), DeskPro (€179) en SeatPro (€229); +€30 per maat-stap.
        // Voor andere producten: variantprijs uit Redis (kleinste maat).
        const smallestSizeBasePrice = isDeskOneProduct
          ? 179
          : isDeskProProduct
          ? 179
          : isSeatProProduct
          ? 229
          : (product.variants.find(v => {
              if (!sizeOptionDef || sizeValues.length === 0) return true;
              return v.selectedOptions?.some(so => so.name === sizeOptionDef.name && so.value === sizeValues[0]);
            })?.price || product.price);

        product.variants.forEach(variant => {
          const variantId = variant.id.split('/').pop() || variant.id;
          const productId = variant.sku || variantId;

          // SEO-vriendelijke titel voor DeskOne/DeskPro:
          // "Zit sta bureau {DeskOne|DeskPro} {formaat} {tafelblad-kleur}"
          // Alleen de tafelblad/leg-kleur (dominante visuele kleur), niet de frame-kleur.
          let defaultTitle: string;
          if (isDeskOneProduct || isDeskProProduct) {
            const brandLabel = isDeskOneProduct ? 'DeskOne' : 'DeskPro';
            const sizeValue = variant.selectedOptions?.find(so => {
              const n = so.name.toLowerCase();
              return n.includes('grootte') || n.includes('size') || n.includes('maat');
            })?.value || '';
            const legColor = variant.selectedOptions?.find(so => {
              const n = so.name.toLowerCase();
              return n.includes('leg') || n.includes('tafelblad') || n.includes('blad');
            })?.value;
            const fallbackColor = variant.selectedOptions?.find(so => {
              const n = so.name.toLowerCase();
              return n.includes('kleur') || n.includes('color');
            })?.value;
            const colorValue = legColor || fallbackColor || '';
            defaultTitle = ['Zit sta bureau', brandLabel, sizeValue, colorValue]
              .filter(Boolean)
              .join(' ')
              .trim()
              .substring(0, 150);
          } else {
            defaultTitle = `${product.name}${variant.title !== 'Default Title' ? ' - ' + variant.title : ''}`.substring(0, 150);
          }

          // Custom title from override or default
          const title = productOverride?.customTitle || defaultTitle;

          const description = productOverride?.customDescription
            || (product.description || '').replace(/<[^>]*>/g, '').replace(/\n/g, ' ').trim().substring(0, 5000);

          const productUrl = `${baseUrl}/products/${product.handle}`;
          const availability = variant.available ? 'in stock' : 'out of stock';

          // Apply size price adjustment: +€40 per size step
          let adjustedPrice = smallestSizeBasePrice;
          if (sizeOptionDef && sizeValues.length > 0) {
            const variantSize = variant.selectedOptions?.find(so => so.name === sizeOptionDef.name)?.value;
            const sizeIndex = variantSize ? sizeValues.indexOf(variantSize) : 0;
            adjustedPrice = smallestSizeBasePrice + (Math.max(0, sizeIndex) * 30);
          }

          // Calculate feed prices (with overrides and discounts)
          const { price, salePrice } = calculateFeedPrices(
            adjustedPrice,
            variant.compareAtPrice,
            productOverride || null,
            settings
          );

          const priceStr = `${price.toFixed(2)} EUR`;
          const salePriceStr = salePrice ? `${salePrice.toFixed(2)} EUR` : null;

          // Use pre-rendered image if available, otherwise fallback to plain square image
          const variantLocalUrl = mapVariantToLocal(variant, product, baseUrl);
          let localImageUrl: string;
          if (productOverride?.customImageUrl) {
            localImageUrl = mapImageToLocal(productOverride.customImageUrl, product, baseUrl);
          } else if (variantLocalUrl) {
            localImageUrl = variantLocalUrl;
          } else {
            const rawImageUrl = variant.image?.url || product.images?.[0]?.url || product.image || '';
            localImageUrl = mapImageToLocal(rawImageUrl, product, baseUrl);
          }

          // Check for pre-rendered image
          const renderedUrl = renderedMap?.[productId];
          const squareImageUrl = renderedUrl || makeDesignImageUrl(localImageUrl, baseUrl, imgSize, bgColor, price, salePrice, false);

          // Additional images (square, without overlay)
          const additionalImages = (product.images || []).slice(1, 10).map(img => {
            const localUrl = mapImageToLocal(img.url, product, baseUrl);
            return makeDesignImageUrl(localUrl, baseUrl, imgSize, bgColor, price, salePrice, false);
          });

          // Color and size from selectedOptions
          const colorOption = variant.selectedOptions?.find(so =>
            so.name.toLowerCase().includes('kleur') || so.name.toLowerCase().includes('color')
          );
          const sizeOption = variant.selectedOptions?.find(so =>
            so.name.toLowerCase().includes('grootte') || so.name.toLowerCase().includes('size') || so.name.toLowerCase().includes('maat')
          );

          xml += `
    <item>
      <g:id><![CDATA[${productId}]]></g:id>
      <g:item_group_id><![CDATA[${itemGroupId}]]></g:item_group_id>
      <title><![CDATA[${title}]]></title>
      <description><![CDATA[${description}]]></description>
      <link><![CDATA[${productUrl}]]></link>
      <g:image_link><![CDATA[${squareImageUrl}]]></g:image_link>`;

          additionalImages.forEach(imgUrl => {
            xml += `
      <g:additional_image_link><![CDATA[${imgUrl}]]></g:additional_image_link>`;
          });

          xml += `
      <g:price><![CDATA[${priceStr}]]></g:price>`;

          if (salePriceStr) {
            xml += `
      <g:sale_price><![CDATA[${salePriceStr}]]></g:sale_price>`;
          }

          xml += `
      <g:availability><![CDATA[${availability}]]></g:availability>
      <g:condition><![CDATA[new]]></g:condition>
      <g:brand><![CDATA[${brandName}]]></g:brand>
      <g:product_type><![CDATA[${fbCategory}]]></g:product_type>
      <g:identifier_exists><![CDATA[${variant.sku ? 'true' : 'false'}]]></g:identifier_exists>`;

          if (variant.sku) {
            xml += `
      <g:mpn><![CDATA[${variant.sku}]]></g:mpn>`;
          }

          if (colorOption) {
            xml += `
      <g:color><![CDATA[${colorOption.value}]]></g:color>`;
          }
          if (sizeOption) {
            xml += `
      <g:size><![CDATA[${sizeOption.value}]]></g:size>`;
          }

          xml += `
      <g:shipping>
        <g:country><![CDATA[NL]]></g:country>
        <g:service><![CDATA[Standard]]></g:service>
        <g:price><![CDATA[0.00 EUR]]></g:price>
      </g:shipping>
    </item>`;
        });
      } else {
        // Product without variants
        const productId = `WASPLEK-${product.id}`;

        const title = productOverride?.customTitle || product.name;
        const description = productOverride?.customDescription
          || (product.description || '').replace(/<[^>]*>/g, '').replace(/\n/g, ' ').trim().substring(0, 5000);

        // Calculate feed prices
        const { price, salePrice } = calculateFeedPrices(
          product.price,
          product.compareAtPrice,
          productOverride || null,
          settings
        );

        const rawImageUrl = productOverride?.customImageUrl
          || product.images?.[0]?.url
          || product.image
          || '';
        const localImageUrl = mapImageToLocal(rawImageUrl, product, baseUrl);
        const productKey = `WASPLEK-${product.id}`;
        const renderedUrl = renderedMap?.[productKey];
        const squareImageUrl = renderedUrl || makeDesignImageUrl(localImageUrl, baseUrl, imgSize, bgColor, price, salePrice, false);

        const priceStr = `${price.toFixed(2)} EUR`;
        const salePriceStr = salePrice ? `${salePrice.toFixed(2)} EUR` : null;

        xml += `
    <item>
      <g:id><![CDATA[${productId}]]></g:id>
      <title><![CDATA[${title}]]></title>
      <description><![CDATA[${description}]]></description>
      <link><![CDATA[${baseUrl}/products/${product.handle}]]></link>
      <g:image_link><![CDATA[${squareImageUrl}]]></g:image_link>
      <g:price><![CDATA[${priceStr}]]></g:price>`;

        if (salePriceStr) {
          xml += `
      <g:sale_price><![CDATA[${salePriceStr}]]></g:sale_price>`;
        }

        xml += `
      <g:availability><![CDATA[${product.stock > 0 ? 'in stock' : 'out of stock'}]]></g:availability>
      <g:condition><![CDATA[new]]></g:condition>
      <g:brand><![CDATA[${brandName}]]></g:brand>
      <g:product_type><![CDATA[${fbCategory}]]></g:product_type>
      <g:identifier_exists><![CDATA[false]]></g:identifier_exists>
      <g:shipping>
        <g:country><![CDATA[NL]]></g:country>
        <g:service><![CDATA[Standard]]></g:service>
        <g:price><![CDATA[0.00 EUR]]></g:price>
      </g:shipping>
    </item>`;
      }
    });

    xml += `
  </channel>
</rss>`;

    console.log('Facebook feed generated successfully');

    return new NextResponse(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error generating Facebook feed:', error);
    return NextResponse.json({ error: 'Failed to generate Facebook feed' }, { status: 500 });
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

