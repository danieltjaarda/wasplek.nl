import { NextRequest, NextResponse } from 'next/server';
import { getDiscountByCode, validateDiscountCode, calculateDiscount } from '@/lib/discountStore';

// POST — validate a discount code and return the discount amount
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, subtotal } = body;

    if (!code) {
      return NextResponse.json({ valid: false, error: 'Voer een kortingscode in' }, { status: 400 });
    }

    if (!subtotal || subtotal <= 0) {
      return NextResponse.json({ valid: false, error: 'Ongeldig bestelbedrag' }, { status: 400 });
    }

    const discount = await getDiscountByCode(code);
    if (!discount) {
      return NextResponse.json({ valid: false, error: 'Ongeldige kortingscode' });
    }

    const validation = validateDiscountCode(discount, subtotal);
    if (!validation.valid) {
      return NextResponse.json({ valid: false, error: validation.error });
    }

    const discountAmount = calculateDiscount(discount, subtotal);

    return NextResponse.json({
      valid: true,
      discountId: discount.id,
      code: discount.code,
      type: discount.type,
      value: discount.value,
      discountAmount,
      description: discount.type === 'percentage'
        ? `${discount.value}% korting`
        : `€${discount.value.toFixed(2)} korting`,
    });
  } catch (error: any) {
    return NextResponse.json({ valid: false, error: 'Er ging iets mis' }, { status: 500 });
  }
}












