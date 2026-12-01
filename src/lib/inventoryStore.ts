import { kvGet, kvSet, kvDel, kvKeys, kvSetBatch, kvDelBatch } from './redis';

// ============================================================
// Inventory data types
// ============================================================

export type InventoryCategory = 'frame' | 'desktop';

export interface InventoryItem {
  id: string;
  category: InventoryCategory;
  sku: string;                    // e.g. "SHB320-D650" or "MDF-DESKPRO-1200x600"
  name: string;                   // e.g. "3-Stage Rectangle Frame" or "MDF Desktop 120x60"
  description?: string;           // e.g. "Load capacity: 120kg, Speed: 35mm/s"
  model?: string;                 // e.g. "SHB320-D650" for frames
  color: string;                  // e.g. "black", "white", "silver", "cairo walnut"
  size?: string;                  // e.g. "1200x600", "1400x700" for desktops
  quantity: number;               // Current stock count
  reserved: number;               // Reserved for pending orders
  costPrice: number;              // Cost price in USD (from supplier PI)
  costCurrency: string;           // Usually "USD"
  supplier: string;               // e.g. "Shenghua"
  supplierRef?: string;           // PI number or reference
  linkedProductIds: string[];     // Linked product IDs from product store
  minStockLevel: number;          // Reorder point - warning when below this
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  inventoryItemId: string;
  type: 'purchase' | 'sale' | 'adjustment' | 'return' | 'reserved' | 'unreserved';
  quantity: number;               // Positive = increase, negative = decrease
  reason?: string;                // e.g. "PI SH20251027XDL001", "Order WASPLEK-123"
  createdAt: string;
  createdBy?: string;
}

// ============================================================
// Key structure in Redis
// ============================================================
const INVENTORY_PREFIX = 'inventory:';
const INVENTORY_LIST_KEY = 'inventory:all';
const MOVEMENT_PREFIX = 'inventory-movement:';
const MOVEMENT_LIST_PREFIX = 'inventory-movements:';

// ============================================================
// Inventory CRUD operations
// ============================================================

export async function getAllInventoryItems(): Promise<InventoryItem[]> {
  const cached = await kvGet<InventoryItem[]>(INVENTORY_LIST_KEY);
  if (cached && Array.isArray(cached)) return cached;

  const keys = await kvKeys(`${INVENTORY_PREFIX}*`);
  const items: InventoryItem[] = [];

  for (const key of keys) {
    // Skip the list key itself
    if (key === INVENTORY_LIST_KEY) continue;
    const item = await kvGet<InventoryItem>(key);
    if (item && item.id) items.push(item);
  }

  if (items.length > 0) {
    await kvSet(INVENTORY_LIST_KEY, items);
  }

  return items;
}

export async function getInventoryItem(id: string): Promise<InventoryItem | null> {
  return kvGet<InventoryItem>(`${INVENTORY_PREFIX}${id}`);
}

export async function getInventoryBySku(sku: string): Promise<InventoryItem | null> {
  const items = await getAllInventoryItems();
  return items.find(i => i.sku === sku) || null;
}

export async function getInventoryByProduct(productId: string): Promise<InventoryItem[]> {
  const items = await getAllInventoryItems();
  return items.filter(i => i.linkedProductIds.includes(productId));
}

export async function saveInventoryItem(item: InventoryItem): Promise<InventoryItem> {
  item.updatedAt = new Date().toISOString();
  await kvSet(`${INVENTORY_PREFIX}${item.id}`, item);
  await invalidateInventoryCache();
  return item;
}

export async function saveInventoryItems(items: InventoryItem[]): Promise<number> {
  const now = new Date().toISOString();
  const entries = items.map(item => {
    item.updatedAt = now;
    return { key: `${INVENTORY_PREFIX}${item.id}`, value: item };
  });

  await kvSetBatch(entries);
  await kvSet(INVENTORY_LIST_KEY, items);
  return items.length;
}

export async function deleteInventoryItem(id: string): Promise<boolean> {
  await kvDel(`${INVENTORY_PREFIX}${id}`);
  await invalidateInventoryCache();
  return true;
}

export async function deleteAllInventory(): Promise<number> {
  const keys = await kvKeys(`${INVENTORY_PREFIX}*`);
  if (keys.length > 0) {
    await kvDelBatch([...keys, INVENTORY_LIST_KEY]);
  } else {
    await kvDel(INVENTORY_LIST_KEY);
  }
  return keys.length;
}

// ============================================================
// Inventory Movements (audit log)
// ============================================================

export async function addMovement(movement: Omit<InventoryMovement, 'id' | 'createdAt'>): Promise<InventoryMovement> {
  const full: InventoryMovement = {
    ...movement,
    id: `mov_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  // Save individual movement
  await kvSet(`${MOVEMENT_PREFIX}${full.id}`, full);

  // Add to the item's movement list
  const listKey = `${MOVEMENT_LIST_PREFIX}${movement.inventoryItemId}`;
  const existing = await kvGet<InventoryMovement[]>(listKey) || [];
  existing.unshift(full); // newest first
  // Keep last 200 movements per item
  const trimmed = existing.slice(0, 200);
  await kvSet(listKey, trimmed);

  return full;
}

export async function getMovements(inventoryItemId: string): Promise<InventoryMovement[]> {
  const listKey = `${MOVEMENT_LIST_PREFIX}${inventoryItemId}`;
  return (await kvGet<InventoryMovement[]>(listKey)) || [];
}

// ============================================================
// Stock adjustment with movement logging
// ============================================================

export async function adjustStock(
  itemId: string,
  quantityChange: number,
  type: InventoryMovement['type'],
  reason?: string
): Promise<InventoryItem | null> {
  const item = await getInventoryItem(itemId);
  if (!item) return null;

  item.quantity += quantityChange;
  if (item.quantity < 0) item.quantity = 0;

  await saveInventoryItem(item);

  // Log the movement
  await addMovement({
    inventoryItemId: itemId,
    type,
    quantity: quantityChange,
    reason,
  });

  return item;
}

export async function reserveStock(
  itemId: string,
  quantity: number,
  reason?: string
): Promise<boolean> {
  const item = await getInventoryItem(itemId);
  if (!item) return false;
  if (item.quantity - item.reserved < quantity) return false; // Not enough available

  item.reserved += quantity;
  await saveInventoryItem(item);

  await addMovement({
    inventoryItemId: itemId,
    type: 'reserved',
    quantity,
    reason,
  });

  return true;
}

export async function unreserveStock(
  itemId: string,
  quantity: number,
  reason?: string
): Promise<boolean> {
  const item = await getInventoryItem(itemId);
  if (!item) return false;

  item.reserved = Math.max(0, item.reserved - quantity);
  await saveInventoryItem(item);

  await addMovement({
    inventoryItemId: itemId,
    type: 'unreserved',
    quantity: -quantity,
    reason,
  });

  return true;
}

// ============================================================
// Cache management
// ============================================================

async function invalidateInventoryCache(): Promise<void> {
  await kvDel(INVENTORY_LIST_KEY);
}

// ============================================================
// Utility
// ============================================================

export function generateInventoryId(): string {
  return `inv_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Get inventory summary stats
 */
export async function getInventoryStats() {
  const items = await getAllInventoryItems();

  const totalItems = items.length;
  const totalUnits = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalReserved = items.reduce((sum, i) => sum + i.reserved, 0);
  const totalValue = items.reduce((sum, i) => sum + (i.quantity * i.costPrice), 0);
  const lowStockItems = items.filter(i => i.quantity <= i.minStockLevel);
  const outOfStockItems = items.filter(i => i.quantity === 0);
  const frameItems = items.filter(i => i.category === 'frame');
  const desktopItems = items.filter(i => i.category === 'desktop');

  return {
    totalItems,
    totalUnits,
    totalReserved,
    totalAvailable: totalUnits - totalReserved,
    totalValue,
    lowStockCount: lowStockItems.length,
    outOfStockCount: outOfStockItems.length,
    frameCount: frameItems.reduce((sum, i) => sum + i.quantity, 0),
    desktopCount: desktopItems.reduce((sum, i) => sum + i.quantity, 0),
    lowStockItems,
  };
}








