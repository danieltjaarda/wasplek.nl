import { NextRequest, NextResponse } from 'next/server';
import { getMollieMode, setMollieMode } from '@/lib/mollie';

/**
 * GET /api/admin/mollie-mode
 * Get the current Mollie mode (live or test)
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const adminSecret = process.env.ADMIN_SECRET;

    if (!adminSecret || authHeader !== `Bearer ${adminSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const mode = await getMollieMode();
    return NextResponse.json({ success: true, mode });
  } catch (error: any) {
    console.error('Error getting Mollie mode:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get Mollie mode' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/mollie-mode
 * Set the Mollie mode (live or test)
 */
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const adminSecret = process.env.ADMIN_SECRET;

    if (!adminSecret || authHeader !== `Bearer ${adminSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { mode } = body as { mode: 'live' | 'test' };

    if (mode !== 'live' && mode !== 'test') {
      return NextResponse.json(
        { success: false, error: 'Mode must be "live" or "test"' },
        { status: 400 }
      );
    }

    await setMollieMode(mode);
    return NextResponse.json({ success: true, mode });
  } catch (error: any) {
    console.error('Error setting Mollie mode:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to set Mollie mode' },
      { status: 500 }
    );
  }
}
