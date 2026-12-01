import { SITE } from '@/lib/site';
import { NextRequest, NextResponse } from 'next/server';
import { getOrder, getInvoiceNumber } from '@/lib/orderStore';
import { jsPDF } from 'jspdf';
import fs from 'fs';
import path from 'path';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const COMPANY = {
  name: 'Wasplek',
  legalName: 'Noord Trading B.V.',
  address: 'Brandemeer 4a',
  zipCity: '8501 TV Joure',
  country: 'Nederland',
  phone: '085 060 8618',
  email: SITE.email,
  kvk: '96813091',
  btw: 'NL867772979B01',
  iban: 'NL91ABNA0417164300',
};

function formatCurrency(amount: number, currency: string): string {
  const symbol = currency.toUpperCase() === 'EUR' ? '€' : currency;
  return `${symbol} ${amount.toFixed(2)}`;
}

function formatDate(isoString: string): string {
  const d = new Date(isoString);
  return d.toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function loadLogoBase64(): string | null {
  try {
    const logoPath = path.join(process.cwd(), 'public', 'wasplek-logo-zwart.png');
    const logoBuffer = fs.readFileSync(logoPath);
    return `data:image/png;base64,${logoBuffer.toString('base64')}`;
  } catch {
    return null;
  }
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const order = await getOrder(id);
    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Bestelling niet gevonden' },
        { status: 404 }
      );
    }

    const invoiceNumber = await getInvoiceNumber(order.id);

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    let y = margin;

    // -- Colors --
    const black = '#1a1a1a';
    const gray = '#6b7280';
    const lightGray = '#e5e7eb';
    const accentColor = '#111827';

    // ================================================================
    // HEADER: Logo + Invoice title
    // ================================================================
    const logoBase64 = loadLogoBase64();
    if (logoBase64) {
      doc.addImage(logoBase64, 'PNG', margin, y, 45, 15);
    } else {
      doc.setFontSize(22);
      doc.setTextColor(accentColor);
      doc.setFont('helvetica', 'bold');
      doc.text('Wasplek', margin, y + 12);
    }

    doc.setFontSize(28);
    doc.setTextColor(accentColor);
    doc.setFont('helvetica', 'bold');
    doc.text('FACTUUR', pageWidth - margin, y + 10, { align: 'right' });

    y += 25;

    // Thin accent line
    doc.setDrawColor(accentColor);
    doc.setLineWidth(0.8);
    doc.line(margin, y, pageWidth - margin, y);
    y += 10;

    // ================================================================
    // INVOICE META (right side) + COMPANY INFO (left side)
    // ================================================================
    const metaStartY = y;

    // Company info (left column)
    doc.setFontSize(9);
    doc.setTextColor(gray);
    doc.setFont('helvetica', 'normal');
    doc.text('VAN', margin, y);
    y += 5;

    doc.setFontSize(10);
    doc.setTextColor(black);
    doc.setFont('helvetica', 'bold');
    doc.text(COMPANY.legalName, margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(`h/o ${COMPANY.name}`, margin, y);
    y += 4.5;
    doc.text(COMPANY.address, margin, y);
    y += 4.5;
    doc.text(COMPANY.zipCity, margin, y);
    y += 4.5;
    doc.text(COMPANY.country, margin, y);
    y += 6;
    doc.setTextColor(gray);
    doc.setFontSize(8.5);
    doc.text(`Tel: ${COMPANY.phone}`, margin, y);
    y += 4;
    doc.text(`E-mail: ${COMPANY.email}`, margin, y);
    y += 4;
    doc.text(`KvK: ${COMPANY.kvk}`, margin, y);
    y += 4;
    doc.text(`BTW: ${COMPANY.btw}`, margin, y);

    // Invoice meta (right column)
    let metaY = metaStartY;
    const metaX = pageWidth - margin;

    doc.setFontSize(9);
    doc.setTextColor(gray);
    doc.text('Factuurnummer:', metaX - 45, metaY);
    doc.setTextColor(black);
    doc.setFont('helvetica', 'bold');
    doc.text(String(invoiceNumber), metaX, metaY, { align: 'right' });
    metaY += 6;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(gray);
    doc.text('Factuurdatum:', metaX - 45, metaY);
    doc.setTextColor(black);
    doc.text(formatDate(order.paidAt || order.createdAt), metaX, metaY, { align: 'right' });
    metaY += 6;

    doc.setTextColor(gray);
    doc.text('Besteldatum:', metaX - 45, metaY);
    doc.setTextColor(black);
    doc.text(formatDate(order.createdAt), metaX, metaY, { align: 'right' });
    metaY += 6;

    doc.setTextColor(gray);
    doc.text('Status:', metaX - 45, metaY);
    const statusText =
      order.status === 'paid' ? 'Betaald'
      : order.status === 'deposit_paid' ? 'Aanbetaald'
      : order.status === 'on_delivery' ? 'Betalen bij levering'
      : order.status.toUpperCase();
    doc.setTextColor(
      order.status === 'paid' ? '#16a34a'
      : order.status === 'deposit_paid' || order.status === 'on_delivery' ? '#b45309'
      : '#dc2626'
    );
    doc.setFont('helvetica', 'bold');
    doc.text(statusText, metaX, metaY, { align: 'right' });

    y = Math.max(y, metaY) + 14;

    // ================================================================
    // CUSTOMER INFO
    // ================================================================
    doc.setFontSize(9);
    doc.setTextColor(gray);
    doc.setFont('helvetica', 'normal');
    doc.text('FACTUUR VOOR', margin, y);
    y += 5;

    const { shippingInfo } = order;
    doc.setFontSize(10);
    doc.setTextColor(black);
    doc.setFont('helvetica', 'bold');
    doc.text(`${shippingInfo.firstName} ${shippingInfo.lastName}`, margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.text(shippingInfo.address, margin, y);
    y += 4.5;
    doc.text(`${shippingInfo.zipCode} ${shippingInfo.city}`, margin, y);
    y += 4.5;
    doc.text(shippingInfo.country, margin, y);
    y += 4.5;
    doc.setTextColor(gray);
    doc.setFontSize(8.5);
    doc.text(`E-mail: ${shippingInfo.email}`, margin, y);
    if (shippingInfo.phone) {
      y += 4;
      doc.text(`Tel: ${shippingInfo.phone}`, margin, y);
    }

    y += 14;

    // ================================================================
    // TABLE HEADER
    // ================================================================
    const col = {
      product: margin,
      qty: margin + contentWidth * 0.55,
      price: margin + contentWidth * 0.70,
      total: pageWidth - margin,
    };

    doc.setFillColor(accentColor);
    doc.rect(margin, y, contentWidth, 8, 'F');

    doc.setFontSize(8.5);
    doc.setTextColor('#ffffff');
    doc.setFont('helvetica', 'bold');
    doc.text('Omschrijving', col.product + 3, y + 5.5);
    doc.text('Aantal', col.qty, y + 5.5);
    doc.text('Prijs', col.price, y + 5.5);
    doc.text('Totaal', col.total - 3, y + 5.5, { align: 'right' });

    y += 8;

    // ================================================================
    // TABLE ROWS
    // ================================================================
    const currency = order.currency || 'EUR';

    doc.setFontSize(9);
    order.lineItems.forEach((item, index) => {
      const rowHeight = 10;

      if (y + rowHeight > doc.internal.pageSize.getHeight() - 60) {
        doc.addPage();
        y = margin;
      }

      if (index % 2 === 0) {
        doc.setFillColor('#f9fafb');
        doc.rect(margin, y, contentWidth, rowHeight, 'F');
      }

      const textY = y + 6.5;
      doc.setTextColor(black);
      doc.setFont('helvetica', 'normal');

      let productName = item.productName;
      if (item.variantTitle && item.variantTitle !== 'Default Title') {
        productName += ` — ${item.variantTitle}`;
      }
      if (item.selectedOptions && item.selectedOptions.length > 0) {
        const opts = item.selectedOptions
          .filter(o => o.value !== 'Default Title')
          .map(o => `${o.name}: ${o.value}`)
          .join(', ');
        if (opts) productName += ` (${opts})`;
      }

      const maxProductWidth = col.qty - col.product - 5;
      const lines = doc.splitTextToSize(productName, maxProductWidth);
      const actualRowHeight = Math.max(rowHeight, lines.length * 4.5 + 4);

      if (index % 2 === 0) {
        doc.setFillColor('#f9fafb');
        doc.rect(margin, y, contentWidth, actualRowHeight, 'F');
      }

      doc.text(lines, col.product + 3, textY);
      doc.text(String(item.quantity), col.qty, textY);
      doc.text(formatCurrency(item.unitPrice, currency), col.price, textY);
      doc.setFont('helvetica', 'bold');
      doc.text(formatCurrency(item.totalPrice, currency), col.total - 3, textY, { align: 'right' });

      y += actualRowHeight;
    });

    // Table bottom line
    doc.setDrawColor(lightGray);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    // ================================================================
    // TOTALS
    // ================================================================
    const totalsX = margin + contentWidth * 0.55;
    const totalsValueX = pageWidth - margin - 3;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(gray);

    doc.text('Subtotaal', totalsX, y);
    doc.setTextColor(black);
    doc.text(formatCurrency(order.subtotal, currency), totalsValueX, y, { align: 'right' });
    y += 6;

    if (order.discount && order.discount > 0) {
      doc.setTextColor(gray);
      const discountLabel = order.discountCode
        ? `Korting (${order.discountCode})`
        : 'Korting';
      doc.text(discountLabel, totalsX, y);
      doc.setTextColor('#16a34a');
      doc.text(`- ${formatCurrency(order.discount, currency)}`, totalsValueX, y, { align: 'right' });
      y += 6;
    }

    doc.setTextColor(gray);
    doc.text('Verzendkosten', totalsX, y);
    doc.setTextColor(black);
    doc.text(
      order.shipping === 0 ? 'Gratis' : formatCurrency(order.shipping, currency),
      totalsValueX,
      y,
      { align: 'right' }
    );
    y += 6;

    doc.setTextColor(gray);
    doc.text('Waarvan BTW (21%)', totalsX, y);
    doc.setTextColor(black);
    doc.text(formatCurrency(order.tax, currency), totalsValueX, y, { align: 'right' });
    y += 3;

    doc.setDrawColor(accentColor);
    doc.setLineWidth(0.5);
    doc.line(totalsX, y, pageWidth - margin, y);
    y += 7;

    doc.setFontSize(12);
    doc.setTextColor(accentColor);
    doc.setFont('helvetica', 'bold');
    doc.text('Totaal', totalsX, y);
    doc.text(formatCurrency(order.total, currency), totalsValueX, y, { align: 'right' });

    y += 6;
    doc.setFontSize(7.5);
    doc.setTextColor(gray);
    doc.setFont('helvetica', 'normal');
    doc.text('Alle prijzen zijn inclusief BTW.', totalsX, y);

    // ================================================================
    // PAYMENT INFO
    // ================================================================
    y += 16;

    if (y > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = margin;
    }

    // Regels eerst verzamelen, zodat het kader meegroeit met de inhoud.
    const paymentLines: string[] = [];

    if (order.paymentMethod) {
      const methodNames: Record<string, string> = {
        ideal: 'iDEAL',
        card: 'Creditcard',
        bancontact: 'Bancontact',
        paypal: 'PayPal',
        klarna: 'Klarna',
        sofort: 'SOFORT',
        on_delivery: 'Bij levering',
      };
      const methodLabel = methodNames[order.paymentMethod] || order.paymentMethod;
      paymentLines.push(`Betaalmethode: ${methodLabel}`);
    }

    if (order.paymentPlan === 'deposit' && order.depositPaidAt) {
      paymentLines.push(
        `Aanbetaald op ${formatDate(order.depositPaidAt)}: ${formatCurrency(order.amountDueNow ?? 0, currency)}`
      );
    }

    if (order.paidAt) {
      paymentLines.push(`Betaald op: ${formatDate(order.paidAt)}`);
    } else if (order.status === 'deposit_paid' || order.status === 'on_delivery') {
      paymentLines.push(
        `Te betalen bij levering: ${formatCurrency(order.amountDueOnDelivery ?? 0, currency)}`
      );
    } else {
      paymentLines.push('Status: Nog niet betaald');
    }

    doc.setFillColor('#f9fafb');
    doc.roundedRect(margin, y, contentWidth, Math.max(20, 9 + paymentLines.length * 4.5), 2, 2, 'F');
    y += 6;

    doc.setFontSize(8.5);
    doc.setTextColor(gray);
    doc.setFont('helvetica', 'normal');

    paymentLines.forEach((line, index) => {
      doc.text(line, margin + 5, y + index * 4.5);
    });

    // ================================================================
    // FOOTER
    // ================================================================
    const footerY = doc.internal.pageSize.getHeight() - 15;
    doc.setDrawColor(lightGray);
    doc.setLineWidth(0.3);
    doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);

    doc.setFontSize(7);
    doc.setTextColor(gray);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `${COMPANY.legalName} h/o ${COMPANY.name}  •  ${COMPANY.address}, ${COMPANY.zipCity}  •  KvK: ${COMPANY.kvk}  •  BTW: ${COMPANY.btw}`,
      pageWidth / 2,
      footerY,
      { align: 'center' }
    );
    doc.text(
      `Tel: ${COMPANY.phone}  •  E-mail: ${COMPANY.email}`,
      pageWidth / 2,
      footerY + 4,
      { align: 'center' }
    );

    // ================================================================
    // OUTPUT
    // ================================================================
    const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
    const filename = `Factuur-${invoiceNumber}.pdf`;

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(pdfBuffer.length),
      },
    });
  } catch (error) {
    console.error('❌ Error generating invoice:', error);
    return NextResponse.json(
      { success: false, error: 'Fout bij genereren factuur' },
      { status: 500 }
    );
  }
}
