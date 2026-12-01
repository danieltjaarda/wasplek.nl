import { kvGet, kvSet, kvDel, kvKeys } from './redis';

// ============================================================
// Discount Code types
// ============================================================

export interface DiscountCode {
  id: string;                   // Unique ID
  code: string;                 // The actual code (e.g. "KORTING10")
  type: 'percentage' | 'fixed'; // Percentage or fixed amount
  value: number;                // e.g. 10 (= 10% or €10)
  minOrderAmount?: number;      // Minimum order amount to use this code
  maxUses?: number;             // Maximum number of uses (0 = unlimited)
  usedCount: number;            // How many times it has been used
  active: boolean;              // Whether the code is active
  expiresAt?: string;           // Optional expiration date (ISO string)
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// Key structure
// ============================================================
const DISCOUNT_PREFIX = 'discount:';
const DISCOUNT_CODE_INDEX = 'discount_code:'; // Index by code for fast lookup

// ============================================================
// CRUD
// ============================================================

export async function createDiscountCode(discount: Omit<DiscountCode, 'id' | 'usedCount' | 'createdAt' | 'updatedAt'>): Promise<DiscountCode> {
  const id = generateDiscountId();
  const now = new Date().toISOString();
  
  const newDiscount: DiscountCode = {
    ...discount,
    id,
    code: discount.code.toUpperCase().trim(),
    usedCount: 0,
    createdAt: now,
    updatedAt: now,
  };

  await kvSet(`${DISCOUNT_PREFIX}${id}`, newDiscount);
  // Index by uppercase code for fast lookup
  await kvSet(`${DISCOUNT_CODE_INDEX}${newDiscount.code}`, id);
  
  return newDiscount;
}

export async function getDiscountCode(id: string): Promise<DiscountCode | null> {
  return kvGet<DiscountCode>(`${DISCOUNT_PREFIX}${id}`);
}

export async function getDiscountByCode(code: string): Promise<DiscountCode | null> {
  const normalizedCode = code.toUpperCase().trim();
  const id = await kvGet<string>(`${DISCOUNT_CODE_INDEX}${normalizedCode}`);
  if (!id) return null;
  return getDiscountCode(id);
}

export async function updateDiscountCode(id: string, updates: Partial<DiscountCode>): Promise<DiscountCode | null> {
  const existing = await getDiscountCode(id);
  if (!existing) return null;

  // If code is being changed, update the index
  if (updates.code && updates.code.toUpperCase().trim() !== existing.code) {
    await kvDel(`${DISCOUNT_CODE_INDEX}${existing.code}`);
    const newCode = updates.code.toUpperCase().trim();
    await kvSet(`${DISCOUNT_CODE_INDEX}${newCode}`, id);
    updates.code = newCode;
  }

  const updated: DiscountCode = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  await kvSet(`${DISCOUNT_PREFIX}${id}`, updated);
  return updated;
}

export async function deleteDiscountCode(id: string): Promise<boolean> {
  const existing = await getDiscountCode(id);
  if (!existing) return false;

  await kvDel(`${DISCOUNT_PREFIX}${id}`);
  await kvDel(`${DISCOUNT_CODE_INDEX}${existing.code}`);
  return true;
}

export async function getAllDiscountCodes(): Promise<DiscountCode[]> {
  const keys = await kvKeys(`${DISCOUNT_PREFIX}*`);
  const discounts: DiscountCode[] = [];
  for (const key of keys) {
    const discount = await kvGet<DiscountCode>(key);
    if (discount && discount.id) discounts.push(discount);
  }
  return discounts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function incrementDiscountUsage(id: string): Promise<void> {
  const discount = await getDiscountCode(id);
  if (!discount) return;
  discount.usedCount += 1;
  discount.updatedAt = new Date().toISOString();
  await kvSet(`${DISCOUNT_PREFIX}${id}`, discount);
}

// ============================================================
// Validation
// ============================================================

export interface ValidateResult {
  valid: boolean;
  discount?: DiscountCode;
  error?: string;
}

export function validateDiscountCode(discount: DiscountCode, orderSubtotal: number): ValidateResult {
  if (!discount.active) {
    return { valid: false, error: 'Deze kortingscode is niet meer actief' };
  }

  if (discount.expiresAt && new Date(discount.expiresAt) < new Date()) {
    return { valid: false, error: 'Deze kortingscode is verlopen' };
  }

  if (discount.maxUses && discount.maxUses > 0 && discount.usedCount >= discount.maxUses) {
    return { valid: false, error: 'Deze kortingscode is al maximaal gebruikt' };
  }

  if (discount.minOrderAmount && orderSubtotal < discount.minOrderAmount) {
    return { valid: false, error: `Minimaal bestelbedrag is €${discount.minOrderAmount.toFixed(2)}` };
  }

  return { valid: true, discount };
}

export function calculateDiscount(discount: DiscountCode, subtotal: number): number {
  if (discount.type === 'percentage') {
    return Math.round((subtotal * discount.value / 100) * 100) / 100;
  }
  // Fixed amount - can't discount more than the subtotal
  return Math.min(discount.value, subtotal);
}

// ============================================================
// Generate discount ID
// ============================================================
function generateDiscountId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `DC-${timestamp}-${random}`;
}












