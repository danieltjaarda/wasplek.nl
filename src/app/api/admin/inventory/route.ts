import { NextRequest, NextResponse } from 'next/server';
import {
  getAllInventoryItems,
  getInventoryItem,
  saveInventoryItem,
  deleteInventoryItem,
  adjustStock,
  getMovements,
  getInventoryStats,
  generateInventoryId,
  InventoryItem,
} from '@/lib/inventoryStore';

const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

function checkAuth(request: NextRequest): boolean {
  const secret =
    request.headers.get('x-admin-secret') ||
    request.nextUrl.searchParams.get('secret');
  return !!ADMIN_SECRET && secret === ADMIN_SECRET;
}

// ============================================================
// GET /api/admin/inventory — List all inventory items + stats
// ============================================================
export async function GET(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const itemId = request.nextUrl.searchParams.get('id');
    const movementsFor = request.nextUrl.searchParams.get('movements');

    // Get movements for a specific item, or ALL movements
    if (movementsFor) {
      if (movementsFor === 'all') {
        // Fetch movements for ALL items and merge
        const allItems = await getAllInventoryItems();
        const allMovements: any[] = [];
        for (const item of allItems) {
          const moves = await getMovements(item.id);
          for (const m of moves) {
            allMovements.push({
              ...m,
              itemName: item.name,
              itemColor: item.color,
              itemSku: item.sku,
              itemSize: item.size,
              itemCategory: item.category,
            });
          }
        }
        // Sort by date, newest first
        allMovements.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return NextResponse.json({ success: true, movements: allMovements });
      }
      const movements = await getMovements(movementsFor);
      return NextResponse.json({ success: true, movements });
    }

    // Get single item
    if (itemId) {
      const item = await getInventoryItem(itemId);
      if (!item) {
        return NextResponse.json({ error: 'Item niet gevonden' }, { status: 404 });
      }
      return NextResponse.json({ success: true, item });
    }

    // Get all items + stats
    const items = await getAllInventoryItems();
    const stats = await getInventoryStats();

    return NextResponse.json({
      success: true,
      items,
      count: items.length,
      stats,
    });
  } catch (error) {
    console.error('❌ Error fetching inventory:', error);
    return NextResponse.json({ error: 'Failed to fetch inventory' }, { status: 500 });
  }
}

// ============================================================
// POST /api/admin/inventory — Create or bulk-create inventory items
// ============================================================
export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const now = new Date().toISOString();

    // Bulk import
    if (body.items && Array.isArray(body.items)) {
      const items: InventoryItem[] = body.items.map((item: Partial<InventoryItem>) => ({
        id: item.id || generateInventoryId(),
        category: item.category || 'frame',
        sku: item.sku || '',
        name: item.name || '',
        description: item.description || '',
        model: item.model || '',
        color: item.color || '',
        size: item.size || undefined,
        quantity: item.quantity ?? 0,
        reserved: item.reserved ?? 0,
        costPrice: item.costPrice ?? 0,
        costCurrency: item.costCurrency || 'USD',
        supplier: item.supplier || 'Shenghua',
        supplierRef: item.supplierRef || '',
        linkedProductIds: item.linkedProductIds || [],
        minStockLevel: item.minStockLevel ?? 5,
        notes: item.notes || '',
        createdAt: now,
        updatedAt: now,
      }));

      // Save each item
      for (const item of items) {
        await saveInventoryItem(item);
      }

      return NextResponse.json({
        success: true,
        message: `${items.length} voorraaditem(s) aangemaakt`,
        count: items.length,
      }, { status: 201 });
    }

    // Single item
    if (!body.name || !body.sku) {
      return NextResponse.json(
        { error: 'Naam en SKU zijn verplicht' },
        { status: 400 }
      );
    }

    const item: InventoryItem = {
      id: body.id || generateInventoryId(),
      category: body.category || 'frame',
      sku: body.sku,
      name: body.name,
      description: body.description || '',
      model: body.model || '',
      color: body.color || '',
      size: body.size || undefined,
      quantity: body.quantity ?? 0,
      reserved: body.reserved ?? 0,
      costPrice: body.costPrice ?? 0,
      costCurrency: body.costCurrency || 'USD',
      supplier: body.supplier || 'Shenghua',
      supplierRef: body.supplierRef || '',
      linkedProductIds: body.linkedProductIds || [],
      minStockLevel: body.minStockLevel ?? 5,
      notes: body.notes || '',
      createdAt: now,
      updatedAt: now,
    };

    await saveInventoryItem(item);

    return NextResponse.json({
      success: true,
      message: `Voorraaditem "${item.name}" aangemaakt`,
      item,
    }, { status: 201 });
  } catch (error) {
    console.error('❌ Error creating inventory item:', error);
    return NextResponse.json({ error: 'Failed to create inventory item' }, { status: 500 });
  }
}

// ============================================================
// PUT /api/admin/inventory — Update item or adjust stock
// ============================================================
export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (!body.id) {
      return NextResponse.json({ error: 'ID is verplicht' }, { status: 400 });
    }

    // Stock adjustment
    if (body.action === 'adjust') {
      const item = await adjustStock(
        body.id,
        body.quantity || 0,
        body.type || 'adjustment',
        body.reason || ''
      );
      if (!item) {
        return NextResponse.json({ error: 'Item niet gevonden' }, { status: 404 });
      }
      return NextResponse.json({ success: true, item });
    }

    // Full update
    const existing = await getInventoryItem(body.id);
    if (!existing) {
      return NextResponse.json({ error: 'Item niet gevonden' }, { status: 404 });
    }

    // Merge updates
    const updated: InventoryItem = {
      ...existing,
      ...body,
      updatedAt: new Date().toISOString(),
    };

    await saveInventoryItem(updated);

    return NextResponse.json({
      success: true,
      message: `Voorraaditem "${updated.name}" bijgewerkt`,
      item: updated,
    });
  } catch (error) {
    console.error('❌ Error updating inventory item:', error);
    return NextResponse.json({ error: 'Failed to update inventory item' }, { status: 500 });
  }
}

// ============================================================
// DELETE /api/admin/inventory?id=xxx — Delete inventory item
// ============================================================
export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const id = request.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'ID is verplicht' }, { status: 400 });
    }

    const item = await getInventoryItem(id);
    if (!item) {
      return NextResponse.json({ error: 'Item niet gevonden' }, { status: 404 });
    }

    await deleteInventoryItem(id);

    return NextResponse.json({
      success: true,
      message: `Voorraaditem "${item.name}" verwijderd`,
    });
  } catch (error) {
    console.error('❌ Error deleting inventory item:', error);
    return NextResponse.json({ error: 'Failed to delete inventory item' }, { status: 500 });
  }
}

