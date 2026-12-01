import { NextRequest, NextResponse } from 'next/server';
import {
  createDiscountCode,
  getAllDiscountCodes,
  updateDiscountCode,
  deleteDiscountCode,
  getDiscountCode,
} from '@/lib/discountStore';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

function isAuthorized(request: NextRequest): boolean {
  const secret =
    request.headers.get('x-admin-secret') ||
    new URL(request.url).searchParams.get('secret') ||
    '';
  return !!ADMIN_SECRET && secret === ADMIN_SECRET;
}

// GET — list all discount codes
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const discounts = await getAllDiscountCodes();
    return NextResponse.json({ success: true, discounts });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST — create a new discount code
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { code, type, value, minOrderAmount, maxUses, active, expiresAt } = body;

    if (!code || !type || value === undefined) {
      return NextResponse.json({ error: 'Code, type en waarde zijn verplicht' }, { status: 400 });
    }

    if (!['percentage', 'fixed'].includes(type)) {
      return NextResponse.json({ error: 'Type moet "percentage" of "fixed" zijn' }, { status: 400 });
    }

    if (typeof value !== 'number' || value <= 0) {
      return NextResponse.json({ error: 'Waarde moet een positief getal zijn' }, { status: 400 });
    }

    if (type === 'percentage' && value > 100) {
      return NextResponse.json({ error: 'Percentage mag niet hoger dan 100% zijn' }, { status: 400 });
    }

    const discount = await createDiscountCode({
      code,
      type,
      value,
      minOrderAmount: minOrderAmount || undefined,
      maxUses: maxUses || undefined,
      active: active !== false,
      expiresAt: expiresAt || undefined,
    });

    return NextResponse.json({ success: true, discount });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT — update a discount code
export async function PUT(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is verplicht' }, { status: 400 });
    }

    const updated = await updateDiscountCode(id, updates);
    if (!updated) {
      return NextResponse.json({ error: 'Kortingscode niet gevonden' }, { status: 404 });
    }

    return NextResponse.json({ success: true, discount: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE — delete a discount code
export async function DELETE(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID is verplicht' }, { status: 400 });
    }

    const deleted = await deleteDiscountCode(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Kortingscode niet gevonden' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}












