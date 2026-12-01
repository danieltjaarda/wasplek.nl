import { NextRequest, NextResponse } from 'next/server';
import {
  getAllOrders,
  getOrder,
  deleteOrder,
  markDeliveryPaymentReceived,
  amountReceived,
  openAmountOnDelivery,
} from '@/lib/orderStore';
import { STOCK_COUNT } from '@/lib/stock';
import { getStockLeft, reconcileStock } from '@/lib/stockLedger';
import { revalidateStorefront } from '@/lib/storefrontCache';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

function checkAuth(request: NextRequest): boolean {
  const secret =
    request.headers.get('x-admin-secret') ||
    request.nextUrl.searchParams.get('secret');
  return !!ADMIN_SECRET && secret === ADMIN_SECRET;
}

// GET /api/admin/orders — List all orders
export async function GET(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const orderId = request.nextUrl.searchParams.get('id');

    // Single order lookup
    if (orderId) {
      const order = await getOrder(orderId);
      if (!order) {
        return NextResponse.json({ error: 'Order niet gevonden' }, { status: 404 });
      }
      return NextResponse.json({ success: true, order });
    }

    // All orders
    const orders = await getAllOrders();

    // Stats
    const stats = {
      total: orders.length,
      paid: orders.filter(o => o.status === 'paid').length,
      pending: orders.filter(o => o.status === 'pending').length,
      failed: orders.filter(o => o.status === 'failed' || o.status === 'canceled' || o.status === 'expired').length,
      // Omzet = wat daadwerkelijk ontvangen is (bij een aanbetaling alleen dat deel).
      revenue: orders.reduce((sum, o) => sum + amountReceived(o), 0),
      // Bestellingen waar nog een bedrag bij levering voor openstaat.
      awaitingDelivery: orders.filter(o => o.status === 'deposit_paid' || o.status === 'on_delivery').length,
      openOnDelivery: orders.reduce((sum, o) => sum + openAmountOnDelivery(o), 0),
    };

    // Voorraad: eerst het voorraadboek naast de bestellingen leggen (herstelt een
    // gemiste bijwerking), dan tonen wat er nog ligt.
    if (await reconcileStock(orders)) {
      revalidateStorefront('voorraadboek hersteld vanuit het adminpaneel');
    }
    const left = await getStockLeft();
    const stock = {
      countedAt: STOCK_COUNT.countedAt,
      frames: Object.entries(STOCK_COUNT.frames).map(([name, counted]) => ({
        name,
        counted,
        left: left.frames[name] ?? 0,
      })),
      tops: Object.entries(STOCK_COUNT.tops).map(([name, counted]) => ({
        name,
        counted,
        left: left.tops[name] ?? 0,
      })),
    };

    return NextResponse.json({
      success: true,
      orders,
      count: orders.length,
      stats,
      stock,
    });
  } catch (error) {
    console.error('❌ Error listing orders:', error);
    return NextResponse.json({ error: 'Failed to list orders' }, { status: 500 });
  }
}

// PATCH /api/admin/orders?id=WASPLEK-xxx (body: { action: 'mark_delivery_paid' })
// Het bedrag bij levering is ontvangen: de order wordt volledig betaald.
export async function PATCH(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const orderId = request.nextUrl.searchParams.get('id');
    if (!orderId) {
      return NextResponse.json({ error: 'Order ID verplicht' }, { status: 400 });
    }

    let body: { action?: string } = {};
    try {
      body = await request.json();
    } catch {
      // lege body: valt hieronder af op de actie
    }
    if (body.action !== 'mark_delivery_paid') {
      return NextResponse.json({ error: 'Onbekende actie' }, { status: 400 });
    }

    const existing = await getOrder(orderId);
    if (!existing) {
      return NextResponse.json({ error: 'Order niet gevonden' }, { status: 404 });
    }

    const updated = await markDeliveryPaymentReceived(orderId);
    if (!updated) {
      return NextResponse.json(
        { error: 'Bij deze order staat geen bedrag open voor bij levering' },
        { status: 409 }
      );
    }

    console.log(`💶 Order ${orderId}: bedrag bij levering ontvangen, gemarkeerd als betaald door admin`);
    return NextResponse.json({ success: true, order: updated });
  } catch (error) {
    console.error('❌ Error updating order:', error);
    return NextResponse.json({ error: 'Failed to update order' }, { status: 500 });
  }
}

// DELETE /api/admin/orders?id=WASPLEK-xxx — Delete single order (via query param)
// DELETE /api/admin/orders (body: { ids: [...] }) — Bulk delete orders
export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Check for single ID via query param
    const orderId = request.nextUrl.searchParams.get('id');

    if (orderId) {
      const deleted = await deleteOrder(orderId);
      if (!deleted) {
        return NextResponse.json({ error: 'Order niet gevonden' }, { status: 404 });
      }
      console.log(`🗑️ Order ${orderId} deleted by admin`);
      return NextResponse.json({ success: true, message: `Order ${orderId} verwijderd` });
    }

    // Bulk delete via request body
    let body: { ids?: string[] } = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Order ID(s) verplicht' }, { status: 400 });
    }

    const ids = body.ids;
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'Order ID(s) verplicht' }, { status: 400 });
    }

    let deletedCount = 0;
    const failed: string[] = [];
    for (const id of ids) {
      const deleted = await deleteOrder(id);
      if (deleted) {
        deletedCount++;
      } else {
        failed.push(id);
      }
    }

    console.log(`🗑️ Bulk delete: ${deletedCount}/${ids.length} orders deleted by admin`);
    return NextResponse.json({
      success: true,
      deletedCount,
      failedCount: failed.length,
      failed: failed.length > 0 ? failed : undefined,
      message: `${deletedCount} bestelling${deletedCount !== 1 ? 'en' : ''} verwijderd`,
    });
  } catch (error) {
    console.error('❌ Error deleting order(s):', error);
    return NextResponse.json({ error: 'Failed to delete order(s)' }, { status: 500 });
  }
}



