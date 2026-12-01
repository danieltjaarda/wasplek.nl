import { SITE } from '@/lib/site';
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { getDesignTemplate, DesignTemplate, DesignElement } from '@/lib/feedStore';

/**
 * GET /api/feed-image?url=...&size=1200&price=299&sale_price=249&discount=17&template=1
 * 
 * Downloads a product image, makes it square, and renders design template
 * overlays (price tags, sale badges, etc.) using sharp + SVG compositing.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const imageUrl = searchParams.get('url');
  const size = parseInt(searchParams.get('size') || '1200', 10);
  const bgColor = searchParams.get('bg') || 'FFFFFF';
  
  // Price data for overlays
  const price = searchParams.get('price') || '';
  const salePrice = searchParams.get('sale_price') || '';
  const discount = searchParams.get('discount') || '';
  
  // Whether to apply design template
  const useTemplate = searchParams.get('template') === '1';
  
  // Or pass template JSON directly (for preview)
  const templateJson = searchParams.get('template_json');

  if (!imageUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });
  }

  try {
    // Fetch the original image
    const response = await fetch(imageUrl, {
      headers: { 'User-Agent': 'Wasplek-FeedBot/1.0' },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch image: ${response.status}` },
        { status: 502 }
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());

    // Parse background color
    const r = parseInt(bgColor.substring(0, 2), 16) || 255;
    const g = parseInt(bgColor.substring(2, 4), 16) || 255;
    const b = parseInt(bgColor.substring(4, 6), 16) || 255;

    // Get design template
    let template: DesignTemplate | null = null;
    if (templateJson) {
      try {
        template = JSON.parse(decodeURIComponent(templateJson));
      } catch { /* ignore */ }
    } else if (useTemplate) {
      template = await getDesignTemplate();
    }

    const canvasSize = template?.canvasSize || size;
    const bgColorHex = template?.backgroundColor || `#${bgColor}`;

    // Parse template background color
    const bgParsed = parseColor(bgColorHex);

    // Calculate image padding
    const padding = template?.imagePadding || 0;
    const paddingPx = Math.round(canvasSize * padding / 100);
    const imageArea = canvasSize - (paddingPx * 2);

    // Resize the product image to fit within the padded area
    const resizedImage = await sharp(buffer)
      .resize(imageArea, imageArea, {
        fit: template?.imagefit || 'contain',
        background: { r: bgParsed.r, g: bgParsed.g, b: bgParsed.b, alpha: 0 },
      })
      .png()
      .toBuffer();

    // Create the canvas with background color
    let canvas = sharp({
      create: {
        width: canvasSize,
        height: canvasSize,
        channels: 4,
        background: { r: bgParsed.r, g: bgParsed.g, b: bgParsed.b, alpha: 1 },
      },
    });

    // Compose layers
    const composites: sharp.OverlayOptions[] = [];

    // Add the product image (centered with padding)
    composites.push({
      input: resizedImage,
      left: paddingPx,
      top: paddingPx,
    });

    // Render design elements
    if (template && template.elements.length > 0) {
      // 1) Render image elements as separate composites
      const imageElements = template.elements.filter(e => e.visible && e.type === 'image' && e.imageUrl);
      for (const el of imageElements) {
        try {
          const imgUrl = el.imageUrl!;
          const absUrl = imgUrl.startsWith('http') ? imgUrl : `${SITE.url}${imgUrl}`;
          const imgResponse = await fetch(absUrl, { headers: { 'User-Agent': 'Wasplek-FeedBot/1.0' } });
          if (imgResponse.ok) {
            const imgBuf = Buffer.from(await imgResponse.arrayBuffer());
            const elW = Math.round(canvasSize * el.width / 100);
            const elH = Math.round(canvasSize * el.height / 100);
            const elX = Math.round(canvasSize * el.x / 100);
            const elY = Math.round(canvasSize * el.y / 100);
            let resizedOverlay = await sharp(imgBuf)
              .resize(elW, elH, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
              .png()
              .toBuffer();
            // Apply rotation if set
            if (el.rotation) {
              resizedOverlay = await sharp(resizedOverlay)
                .rotate(el.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
                .png()
                .toBuffer();
            }
            composites.push({ input: resizedOverlay, left: elX, top: elY });
          }
        } catch (e) {
          console.error('Failed to composite image overlay:', e);
        }
      }

      // 2) Render text/shape elements as SVG overlay
      const nonImageElements = template.elements.filter(e => e.type !== 'image');
      const svgOverlay = renderDesignElementsSVG(
        nonImageElements,
        canvasSize,
        { price, salePrice, discount }
      );
      
      if (svgOverlay) {
        const svgBuffer = Buffer.from(svgOverlay);
        composites.push({
          input: svgBuffer,
          left: 0,
          top: 0,
        });
      }
    }

    const result = await canvas
      .composite(composites)
      .jpeg({ quality: 92 })
      .toBuffer();

    return new NextResponse(result as unknown as BodyInit, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        'Content-Length': result.length.toString(),
      },
    });
  } catch (error) {
    console.error('Error processing feed image:', error);
    return NextResponse.json(
      { error: 'Failed to process image' },
      { status: 500 }
    );
  }
}

/**
 * Render design elements as a single SVG overlay
 */
function renderDesignElementsSVG(
  elements: DesignElement[],
  canvasSize: number,
  data: { price: string; salePrice: string; discount: string }
): string | null {
  const visibleElements = elements.filter(e => e.visible);
  if (visibleElements.length === 0) return null;

  let svgContent = '';

  for (const el of visibleElements) {
    const x = Math.round(canvasSize * el.x / 100);
    const y = Math.round(canvasSize * el.y / 100);
    const w = Math.round(canvasSize * el.width / 100);
    const h = Math.round(canvasSize * el.height / 100);
    const fontSize = Math.round(canvasSize * el.fontSize / 100);
    const br = Math.round(Math.min(w, h) * el.borderRadius / 100);

    // Replace template variables in content
    let text = (el.content || '')
      .replace('{{price}}', data.price)
      .replace('{{sale_price}}', data.salePrice || data.price)
      .replace('{{discount}}', data.discount);

    // Skip sale badge if no discount
    if (el.type === 'sale_badge' && (!data.discount || data.discount === '0')) {
      continue;
    }

    // Shadow filter
    const filterId = `shadow_${el.id.replace(/[^a-zA-Z0-9]/g, '')}`;
    let filterDef = '';
    let filterRef = '';
    if (el.shadow) {
      const shadowBlur = el.shadowBlur || 8;
      const shadowCol = el.shadowColor || 'rgba(0,0,0,0.2)';
      filterDef = `
        <filter id="${filterId}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="${shadowBlur / 2}" flood-color="${shadowCol}" flood-opacity="0.3"/>
        </filter>`;
      filterRef = ` filter="url(#${filterId})"`;
    }

    if (filterDef) {
      svgContent += filterDef;
    }

    // Rotation transform
    const rotation = el.rotation || 0;
    const rotateAttr = rotation ? ` transform="rotate(${rotation}, ${x + w / 2}, ${y + h / 2})"` : '';

    // Render based on type
    if (el.type === 'shape') {
      svgContent += `
        <rect x="${x}" y="${y}" width="${w}" height="${h}" 
              rx="${br}" ry="${br}"
              fill="${el.backgroundColor}" 
              opacity="${el.opacity}"${filterRef}${rotateAttr}/>`;
    } else {
      // All text-based elements (price, sale_badge, text, logo)
      const bgOpacity = el.backgroundColor === 'transparent' ? 0 : el.opacity;
      
      // Group with rotation
      if (rotation) svgContent += `<g transform="rotate(${rotation}, ${x + w / 2}, ${y + h / 2})">`;

      // Background rect
      if (bgOpacity > 0) {
        svgContent += `
        <rect x="${x}" y="${y}" width="${w}" height="${h}" 
              rx="${br}" ry="${br}"
              fill="${el.backgroundColor}" 
              opacity="${bgOpacity}"${filterRef}/>`;
      }

      // Text
      const textX = x + w / 2;
      const textY = y + h / 2;
      
      // Handle strikethrough for old price
      const isOldPrice = el.content?.includes('{{price}}') && el.type === 'text' && data.salePrice;
      
      svgContent += `
        <text x="${textX}" y="${textY}" 
              text-anchor="middle" 
              dominant-baseline="central"
              font-family="${el.fontFamily || 'Arial'}, Helvetica, sans-serif"
              font-size="${fontSize}px"
              font-weight="${el.fontWeight}"
              fill="${el.textColor}"
              opacity="${el.opacity}"
              ${isOldPrice ? 'text-decoration="line-through"' : ''}
              >${escapeXml(text)}</text>`;

      if (rotation) svgContent += `</g>`;
    }
  }

  if (!svgContent) return null;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasSize}" height="${canvasSize}" viewBox="0 0 ${canvasSize} ${canvasSize}">
    <defs></defs>
    ${svgContent}
  </svg>`;
}

/**
 * Parse a CSS color string to RGB
 */
function parseColor(color: string): { r: number; g: number; b: number } {
  // Handle hex
  if (color.startsWith('#')) {
    const hex = color.slice(1);
    return {
      r: parseInt(hex.substring(0, 2), 16) || 255,
      g: parseInt(hex.substring(2, 4), 16) || 255,
      b: parseInt(hex.substring(4, 6), 16) || 255,
    };
  }
  // Handle rgba
  const rgbaMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbaMatch) {
    return {
      r: parseInt(rgbaMatch[1]),
      g: parseInt(rgbaMatch[2]),
      b: parseInt(rgbaMatch[3]),
    };
  }
  return { r: 255, g: 255, b: 255 };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
