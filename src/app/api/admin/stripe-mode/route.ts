import { NextRequest, NextResponse } from 'next/server';
import { getStripeMode, setStripeMode } from '@/lib/stripe';

/**
 * GET /api/admin/stripe-mode
 * Get the current Stripe mode (live or test)
 */
export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authHeader = request.headers.get('authorization');
    const adminSecret = process.env.ADMIN_SECRET;
    
    if (!adminSecret || authHeader !== `Bearer ${adminSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const mode = await getStripeMode();
    return NextResponse.json({ success: true, mode });
  } catch (error: any) {
    console.error('Error getting Stripe mode:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get Stripe mode' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/stripe-mode
 * Set the Stripe mode (live or test)
 */
export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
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

    await setStripeMode(mode);
    return NextResponse.json({ success: true, mode });
  } catch (error: any) {
    console.error('Error setting Stripe mode:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to set Stripe mode' },
      { status: 500 }
    );
  }
}



