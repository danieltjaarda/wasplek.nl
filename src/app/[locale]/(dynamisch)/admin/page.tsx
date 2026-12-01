'use client';

import { SITE } from '@/lib/site';
import React, { useState, useEffect, useCallback, useRef } from 'react';

// ============================================================
// Types
// ============================================================
interface StoredProduct {
  id: string;
  handle: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  category: string;
  image: string;
  images: { url: string; altText?: string }[];
  tags: string[];
  variants: any[];
  options: any[];
  stock: number;
  source: string;
  createdAt: string;
  updatedAt: string;
  isDeskOne?: boolean;
  isSeatPro?: boolean;
  addOns?: any[];
}

interface StoredCollection {
  id: string;
  handle: string;
  title: string;
  description: string;
  productIds: string[];
  createdAt: string;
  updatedAt: string;
}

interface ScrapeResult {
  success: boolean;
  message: string;
  summary: {
    productsScraped: number;
    productsSaved: number;
    productsDeleted: number;
    collectionsScraped: number;
    collectionsSaved: number;
  };
  products: { id: string; name: string; handle: string; price: number; variants: number; images: number; hasVideo: boolean; hasAddOns: boolean }[];
  collections: { id: string; title: string; handle: string; productCount: number }[];
}

// ============================================================
// Image mapping — same logic as product page
// Maps Shopify CDN URLs to local /deskone/ and /deskone/Photoroom-2/ photos
// ============================================================
function mapProductImage(url: string, product: { handle: string; isDeskOne?: boolean }): string {
  if (!url) return '';
  const handle = (product.handle || '').toLowerCase();
  const isDeskOne = (product.isDeskOne || handle.includes('deskone') || handle.includes('desk-one'))
    && !handle.includes('deskpro') && !handle.includes('desk-pro');
  const isDeskPro = handle.includes('deskpro') || handle.includes('desk-pro');

  try {
    const filename = url.split('/').pop()?.split('?')[0];
    if (!filename) return url;

    if (isDeskOne) {
      const jpgFilename = filename.replace('.webp', '.jpg');
      return `/deskone/${jpgFilename}`;
    }
    if (isDeskPro) {
      const jpgFilename = filename.replace('.webp', '.jpg').replace('.png', '.jpg');
      return `/deskone/Photoroom-2/${jpgFilename}`;
    }
  } catch {
    // fallback
  }
  return url;
}

// Map DeskOne variant title to local file: "Black / Walnoot / 140x70 cm" → "/deskone/variant_Black_Walnoot_140x70_cm.jpg"
function mapVariantToLocal(variant: { title?: string }, product: { handle: string; isDeskOne?: boolean }): string | null {
  const handle = (product.handle || '').toLowerCase();
  const isDeskOne = (product.isDeskOne || handle.includes('deskone') || handle.includes('desk-one'))
    && !handle.includes('deskpro') && !handle.includes('desk-pro');
  if (!isDeskOne) return null;
  const title = variant.title;
  if (!title || title === 'Default Title') return null;
  const filename = `variant_${title.replace(/ \/ /g, '_').replace(/ /g, '_')}.jpg`;
  return `/deskone/${filename}`;
}

// Get the best image for a variant
function getVariantImage(variant: any, product: StoredProduct): string {
  // 1) Try DeskOne variant-title-based mapping first
  const localVariant = mapVariantToLocal(variant, product);
  if (localVariant) return localVariant;

  // 2) Try variant's own image
  const variantImg = variant.image?.url || variant.imageUrl;
  if (variantImg) return mapProductImage(variantImg, product);

  // 3) Fallback to product main image
  return getProductThumb(product);
}

function getProductThumb(product: StoredProduct): string {
  const raw = product.images?.[0]?.url || product.image || '';
  return mapProductImage(raw, product) || '';
}

// ============================================================
// Icons (inline SVGs like Shopify uses)
// ============================================================
const Icons = {
  home: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2.5 7.5L10 1.667 17.5 7.5V16.667a1.667 1.667 0 01-1.667 1.666H4.167A1.667 1.667 0 012.5 16.667V7.5z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M7.5 18.333V10h5v8.333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  products: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M1.667 5.833L10 1.667l8.333 4.166v8.334L10 18.333l-8.333-4.166V5.833z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.667 5.833L10 10m0 0l8.333-4.167M10 10v8.333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  collections: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2.5 2.5h6.667v6.667H2.5V2.5zM10.833 2.5H17.5v6.667h-6.667V2.5zM2.5 10.833h6.667V17.5H2.5v-6.667zM10.833 10.833H17.5V17.5h-6.667v-6.667z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  scrape: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M1.667 10A8.333 8.333 0 0110 1.667 8.333 8.333 0 0118.333 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M18.333 10A8.333 8.333 0 0110 18.333 8.333 8.333 0 011.667 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 3"/>
      <path d="M10 6.667V10l2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  search: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="9.167" cy="9.167" r="5.833" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M17.5 17.5l-3.625-3.625" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  trash: (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2.5 5h15M6.667 5V3.333A1.667 1.667 0 018.333 1.667h3.334a1.667 1.667 0 011.666 1.666V5m2.5 0v11.667a1.667 1.667 0 01-1.666 1.666H5.833a1.667 1.667 0 01-1.666-1.666V5h11.666z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  chevronRight: (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7.5 15l5-5-5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  store: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.333 9.167V16.667a1.667 1.667 0 001.667 1.666h10a1.667 1.667 0 001.667-1.666V9.167" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.667 5l1.666-3.333h13.334L18.333 5H1.667z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M1.667 5v2.5a2.5 2.5 0 005 0V5m0 2.5a2.5 2.5 0 005 0V5m0 2.5a2.5 2.5 0 005 0V5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  check: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16.667 5L7.5 14.167 3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  menu: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2.5 5h15M2.5 10h15M2.5 15h15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  discount: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M1.667 10.833V5.833a4.167 4.167 0 014.166-4.166h5a.833.833 0 01.59.244l7.333 7.333a.833.833 0 010 1.179l-5 5a.833.833 0 01-1.179 0L5.244 8.09a.833.833 0 01-.244-.59v-1.667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="7.5" cy="5.833" r="1.25" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M7.5 12.5l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  inventory: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="2.5" y="3.333" width="15" height="13.334" rx="1.5" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M2.5 7.5h15M7.5 7.5v9.167M12.5 7.5v9.167" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M5 5.417h2M9.5 5.417h1M14 5.417h1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  feeds: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.333 3.333h13.334v13.334H3.333z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M3.333 7.5h13.334M7.5 7.5V16.667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="5.417" cy="5.417" r="1.25" fill="currentColor"/>
      <path d="M10 11.667h4.167M10 14.167h2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
};

// ============================================================
// Main Admin Component
// ============================================================
export default function AdminPage() {
  const [secret, setSecret] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activePage, setActivePage] = useState<'dashboard' | 'products' | 'collections' | 'orders' | 'discounts' | 'inventory' | 'feeds' | 'scrape'>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Data state
  const [products, setProducts] = useState<StoredProduct[]>([]);
  const [collections, setCollections] = useState<StoredCollection[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [collectionsLoading, setCollectionsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Orders state
  const [orders, setOrders] = useState<any[]>([]);
  const [orderStats, setOrderStats] = useState<any>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Discount codes state
  const [discountCodes, setDiscountCodes] = useState<any[]>([]);
  const [discountsLoading, setDiscountsLoading] = useState(false);

  // Inventory state
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [inventoryStats, setInventoryStats] = useState<any>(null);
  const [inventoryLoading, setInventoryLoading] = useState(false);

  // Scrape state
  const [isScraping, setIsScraping] = useState(false);
  const [scrapeResult, setScrapeResult] = useState<ScrapeResult | null>(null);
  const [scrapeError, setScrapeError] = useState('');

  // Stripe mode state
  const [stripeMode, setStripeMode] = useState<'live' | 'test'>('live');
  const [stripeModeLoading, setStripeModeLoading] = useState(false);

  // Mollie mode state
  const [mollieMode, setMollieMode] = useState<'live' | 'test'>('live');
  const [mollieModeLoading, setMollieModeLoading] = useState(false);

  // Delete
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // ---- Auth ----
  // Restore secret from sessionStorage on mount and validate it
  useEffect(() => {
    const stored = sessionStorage.getItem('admin_secret');
    if (stored) {
      setSecret(stored);
      // Validate stored secret against API before auto-login
      fetch(`/api/admin/discount-codes?secret=${encodeURIComponent(stored)}`)
        .then(res => {
          if (res.ok) setIsAuthenticated(true);
          else sessionStorage.removeItem('admin_secret');
        })
        .catch(() => sessionStorage.removeItem('admin_secret'));
    }
  }, []);

  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const handleLogin = async () => {
    if (!secret.trim()) return;
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await fetch(`/api/admin/discount-codes?secret=${encodeURIComponent(secret.trim())}`);
      const data = await res.json();
      if (res.ok && data.success !== false && res.status !== 401) {
        sessionStorage.setItem('admin_secret', secret.trim());
        setIsAuthenticated(true);
      } else {
        setLoginError('Verkeerd wachtwoord. Probeer opnieuw.');
      }
    } catch {
      setLoginError('Verbindingsfout. Probeer opnieuw.');
    } finally {
      setLoginLoading(false);
    }
  };

  // ---- Data loading ----
  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const params = new URLSearchParams({ secret });
      if (searchQuery) params.set('search', searchQuery);
      const res = await fetch(`/api/admin/products?${params}`);
      const data = await res.json();
      if (data.success) setProducts(data.products);
    } catch (e) {
      console.error(e);
    } finally {
      setProductsLoading(false);
    }
  }, [secret, searchQuery]);

  const loadCollections = useCallback(async () => {
    setCollectionsLoading(true);
    try {
      const res = await fetch(`/api/admin/collections?secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success) setCollections(data.collections);
    } catch (e) {
      console.error(e);
    } finally {
      setCollectionsLoading(false);
    }
  }, [secret]);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await fetch(`/api/admin/orders?secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success) {
        setOrders(data.orders);
        setOrderStats({ ...data.stats, stock: data.stock });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOrdersLoading(false);
    }
  }, [secret]);

  const loadDiscountCodes = useCallback(async () => {
    setDiscountsLoading(true);
    try {
      const res = await fetch(`/api/admin/discount-codes?secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success) setDiscountCodes(data.discounts);
    } catch (e) {
      console.error(e);
    } finally {
      setDiscountsLoading(false);
    }
  }, [secret]);

  const loadInventory = useCallback(async () => {
    setInventoryLoading(true);
    try {
      const res = await fetch(`/api/admin/inventory?secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success) {
        setInventoryItems(data.items);
        setInventoryStats(data.stats);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setInventoryLoading(false);
    }
  }, [secret]);

  const handleScrape = async () => {
    setIsScraping(true);
    setScrapeError('');
    setScrapeResult(null);
    try {
      const res = await fetch('/api/admin/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
        body: JSON.stringify({ secret, replaceExisting: true }),
      });
      const data = await res.json();
      if (!res.ok) { setScrapeError(data.error || `HTTP ${res.status}`); return; }
      setScrapeResult(data);
      loadProducts();
      loadCollections();
    } catch (e: any) {
      setScrapeError(e.message || 'Onbekende fout');
    } finally {
      setIsScraping(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/products/${id}?secret=${encodeURIComponent(secret)}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) { setProducts(prev => prev.filter(p => p.id !== id)); setDeleteConfirm(null); }
    } catch (e) { console.error(e); }
  };

  // Load Stripe mode
  const loadStripeMode = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetch('/api/admin/stripe-mode', {
        headers: { 'Authorization': `Bearer ${secret}` },
      });
      const data = await res.json();
      if (data.success) {
        setStripeMode(data.mode);
      }
    } catch (e) {
      console.error('Failed to load Stripe mode:', e);
    }
  }, [secret, isAuthenticated]);

  // Toggle Stripe mode
  const toggleStripeMode = async () => {
    setStripeModeLoading(true);
    try {
      const newMode = stripeMode === 'live' ? 'test' : 'live';
      const res = await fetch('/api/admin/stripe-mode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${secret}`,
        },
        body: JSON.stringify({ mode: newMode }),
      });
      const data = await res.json();
      if (data.success) {
        setStripeMode(newMode);
      } else {
        alert(`Fout: ${data.error || 'Kon modus niet wijzigen'}`);
      }
    } catch (e: any) {
      alert(`Fout: ${e.message || 'Kon modus niet wijzigen'}`);
    } finally {
      setStripeModeLoading(false);
    }
  };

  // Load Mollie mode
  const loadMollieMode = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetch('/api/admin/mollie-mode', {
        headers: { 'Authorization': `Bearer ${secret}` },
      });
      const data = await res.json();
      if (data.success) {
        setMollieMode(data.mode);
      }
    } catch (e) {
      console.error('Failed to load Mollie mode:', e);
    }
  }, [secret, isAuthenticated]);

  // Toggle Mollie mode
  const toggleMollieMode = async () => {
    setMollieModeLoading(true);
    try {
      const newMode = mollieMode === 'live' ? 'test' : 'live';
      const res = await fetch('/api/admin/mollie-mode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${secret}`,
        },
        body: JSON.stringify({ mode: newMode }),
      });
      const data = await res.json();
      if (data.success) {
        setMollieMode(newMode);
      } else {
        alert(`Fout: ${data.error || 'Kon modus niet wijzigen'}`);
      }
    } catch (e: any) {
      alert(`Fout: ${e.message || 'Kon modus niet wijzigen'}`);
    } finally {
      setMollieModeLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    loadStripeMode();
    loadMollieMode();
    loadProducts();
    loadCollections();
    loadOrders();
    loadDiscountCodes();
    loadInventory();
  }, [isAuthenticated, loadProducts, loadCollections, loadOrders, loadDiscountCodes, loadInventory, loadMollieMode]);

  // ============================================================
  // LOGIN SCREEN
  // ============================================================
  if (!isAuthenticated) {
    return (
      <div style={{ all: 'unset', display: 'block', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
        <div className="admin-login">
          <style jsx>{`
            .admin-login {
              min-height: 100vh;
              background: #f6f6f7;
              display: flex;
              align-items: center;
              justify-content: center;
              padding: 20px;
            }
            .admin-login * { cursor: default !important; }
            .admin-login button { cursor: pointer !important; }
            .admin-login input { cursor: text !important; }
            .login-card {
              background: white;
              border-radius: 12px;
              box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04);
              padding: 40px;
              width: 100%;
              max-width: 400px;
            }
            .login-logo {
              text-align: center;
              margin-bottom: 32px;
            }
            .login-logo-icon {
              width: 48px;
              height: 48px;
              background: #1a1a1a;
              border-radius: 12px;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              margin-bottom: 16px;
            }
            .login-logo h1 {
              font-size: 20px;
              font-weight: 600;
              color: #1a1a1a;
              margin: 0 0 4px;
            }
            .login-logo p {
              font-size: 14px;
              color: #6d7175;
              margin: 0;
            }
            .login-input {
              width: 100%;
              padding: 10px 12px;
              border: 1px solid #c9cccf;
              border-radius: 8px;
              font-size: 14px;
              outline: none;
              transition: border-color 0.15s;
              box-sizing: border-box;
              background: white;
              color: #1a1a1a;
            }
            .login-input:focus {
              border-color: #1a1a1a;
              box-shadow: 0 0 0 1px #1a1a1a;
            }
            .login-btn {
              width: 100%;
              padding: 10px;
              background: #1a1a1a;
              color: white;
              border: none;
              border-radius: 8px;
              font-size: 14px;
              font-weight: 600;
              margin-top: 16px;
              transition: background 0.15s;
            }
            .login-btn:hover { background: #333; }
          `}</style>
          <div className="login-card">
            <div className="login-logo">
              <div className="login-logo-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <h1>Wasplek beheer</h1>
              <p>Log in om verder te gaan</p>
            </div>
            <input
              type="password"
              value={secret}
              onChange={e => { setSecret(e.target.value); setLoginError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              placeholder="Admin wachtwoord"
              className="login-input"
              style={loginError ? { borderColor: '#d82c0d', boxShadow: '0 0 0 1px #d82c0d' } : {}}
              autoFocus
            />
            {loginError && (
              <p style={{ color: '#d82c0d', fontSize: 13, margin: '8px 0 0', textAlign: 'center' }}>
                {loginError}
              </p>
            )}
            <button onClick={handleLogin} disabled={loginLoading} className="login-btn" style={loginLoading ? { opacity: 0.7 } : {}}>
              {loginLoading ? 'Controleren...' : 'Inloggen'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================
  // MAIN ADMIN UI
  // ============================================================
  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: Icons.home },
    { id: 'orders' as const, label: 'Bestellingen', icon: Icons.store },
    { id: 'products' as const, label: 'Producten', icon: Icons.products },
    { id: 'collections' as const, label: 'Collecties', icon: Icons.collections },
    { id: 'inventory' as const, label: 'Voorraad', icon: Icons.inventory },
    { id: 'discounts' as const, label: 'Kortingscodes', icon: Icons.discount },
    { id: 'feeds' as const, label: 'Feed Editor', icon: Icons.feeds },
    { id: 'scrape' as const, label: 'Importeren', icon: Icons.scrape },
  ];

  return (
    <div style={{ all: 'unset', display: 'block', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      <style jsx global>{`
        .admin-root, .admin-root * {
          box-sizing: border-box;
          cursor: default !important;
        }
        .admin-root a, .admin-root button, .admin-root [role="button"] {
          cursor: pointer !important;
        }
        .admin-root input, .admin-root textarea {
          cursor: text !important;
        }
        .admin-root {
          background: #f6f6f7 !important;
          color: #1a1a1a !important;
          min-height: 100vh;
        }
      `}</style>

      <div style={{ display: 'flex', minHeight: '100vh', background: '#f6f6f7' }}>
        {/* ==================== SIDEBAR ==================== */}
        {/* Mobile overlay */}
        {mobileSidebarOpen && (
          <div
            onClick={() => setMobileSidebarOpen(false)}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 40 }}
          />
        )}

        <aside style={{
          width: sidebarOpen ? 240 : 0,
          minHeight: '100vh',
          background: '#1a1a1a',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.2s ease',
          overflow: 'hidden',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 50,
        }}>
          {/* Sidebar Header */}
          <div style={{ padding: '20px 16px 12px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 32, height: 32, background: '#333', borderRadius: 8,
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 2L2 7l10 5 10-5-10-5z" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'white', whiteSpace: 'nowrap' }}>Wasplek</div>
                <div style={{ fontSize: 11, color: '#8c9196', whiteSpace: 'nowrap' }}>Admin Panel</div>
              </div>
            </div>
          </div>

          {/* Nav Items */}
          <nav style={{ padding: '8px 8px', flex: 1 }}>
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => { setActivePage(item.id); setMobileSidebarOpen(false); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: activePage === item.id ? 'rgba(255,255,255,0.1)' : 'transparent',
                  color: activePage === item.id ? 'white' : '#b5b5b5',
                  fontSize: 14,
                  fontWeight: activePage === item.id ? 500 : 400,
                  textAlign: 'left',
                  marginBottom: 2,
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ flexShrink: 0 }}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Sidebar Footer */}
          <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
            <a
              href="/"
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                fontSize: 13, color: '#8c9196', textDecoration: 'none',
                padding: '6px 4px', borderRadius: 6,
              }}
            >
              {Icons.store}
              <span style={{ whiteSpace: 'nowrap' }}>Terug naar webshop</span>
            </a>
          </div>
        </aside>

        {/* ==================== MAIN CONTENT ==================== */}
        <div style={{
          flex: 1,
          marginLeft: sidebarOpen ? 240 : 0,
          transition: 'margin-left 0.2s ease',
          minHeight: '100vh',
        }}>
          {/* Top Bar */}
          <header style={{
            background: 'white',
            borderBottom: '1px solid #e1e3e5',
            padding: '0 24px',
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 30,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                style={{
                  background: 'none', border: 'none', padding: 4, borderRadius: 6,
                  color: '#6d7175', display: 'flex',
                }}
              >
                {Icons.menu}
              </button>
              <h1 style={{ fontSize: 16, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>
                {navItems.find(n => n.id === activePage)?.label || 'Dashboard'}
              </h1>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#6d7175' }}>
              <span style={{
                background: '#f1f2f3',
                padding: '4px 10px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 500,
              }}>
                {products.length} producten
              </span>
            </div>
          </header>

          {/* Page Content */}
          <div style={{ padding: '24px', maxWidth: 1200, margin: '0 auto' }}>
            {/* ==================== DASHBOARD ==================== */}
            {activePage === 'dashboard' && (
              <DashboardPage 
                products={products} 
                collections={collections} 
                onNavigate={setActivePage} 
                inventoryStats={inventoryStats}
                stripeMode={stripeMode}
                stripeModeLoading={stripeModeLoading}
                onToggleStripeMode={toggleStripeMode}
                mollieMode={mollieMode}
                mollieModeLoading={mollieModeLoading}
                onToggleMollieMode={toggleMollieMode}
              />
            )}

            {/* ==================== PRODUCTS ==================== */}
            {activePage === 'products' && (
              <ProductsPage
                products={products}
                loading={productsLoading}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                onSearch={loadProducts}
                onDelete={handleDelete}
                deleteConfirm={deleteConfirm}
                setDeleteConfirm={setDeleteConfirm}
                onNavigate={setActivePage}
              />
            )}

            {/* ==================== COLLECTIONS ==================== */}
            {activePage === 'collections' && (
              <CollectionsPage
                collections={collections}
                loading={collectionsLoading}
                onRefresh={loadCollections}
                products={products}
              />
            )}

            {/* ==================== ORDERS ==================== */}
            {activePage === 'orders' && (
              <OrdersPage
                orders={orders}
                stats={orderStats}
                loading={ordersLoading}
                onRefresh={loadOrders}
                secret={secret}
              />
            )}

            {/* ==================== INVENTORY ==================== */}
            {activePage === 'inventory' && (
              <InventoryPage
                items={inventoryItems}
                stats={inventoryStats}
                loading={inventoryLoading}
                onRefresh={loadInventory}
                secret={secret}
                products={products}
              />
            )}

            {/* ==================== DISCOUNT CODES ==================== */}
            {activePage === 'discounts' && (
              <DiscountCodesPage
                discounts={discountCodes}
                loading={discountsLoading}
                onRefresh={loadDiscountCodes}
                secret={secret}
              />
            )}

            {/* ==================== FEED EDITOR ==================== */}
            {activePage === 'feeds' && (
              <FeedEditorPage
                products={products}
                secret={secret}
              />
            )}

            {/* ==================== SCRAPE / IMPORT ==================== */}
            {activePage === 'scrape' && (
              <ScrapePage
                isScraping={isScraping}
                scrapeResult={scrapeResult}
                scrapeError={scrapeError}
                onScrape={handleScrape}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SHARED COMPONENTS
// ============================================================
function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: 'white',
      borderRadius: 12,
      border: '1px solid #e1e3e5',
      boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
      ...style,
    }}>
      {children}
    </div>
  );
}

function Badge({ children, variant = 'default' }: { children: React.ReactNode; variant?: 'default' | 'success' | 'warning' | 'info' }) {
  const colors = {
    default: { bg: '#f1f2f3', color: '#6d7175' },
    success: { bg: '#e4f5e9', color: '#1a7f37' },
    warning: { bg: '#fff5e6', color: '#916a00' },
    info: { bg: '#e8f0fe', color: '#1a56db' },
  };
  const c = colors[variant];
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 8px',
      borderRadius: 6,
      fontSize: 12,
      fontWeight: 500,
      background: c.bg,
      color: c.color,
    }}>
      {children}
    </span>
  );
}

function Spinner() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <div style={{
        width: 32, height: 32,
        border: '3px solid #e1e3e5',
        borderTopColor: '#1a1a1a',
        borderRadius: '50%',
        animation: 'admin-spin 0.6s linear infinite',
      }}>
        <style>{`@keyframes admin-spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}

function EmptyState({ icon, title, description, action }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card>
      <div style={{ padding: '60px 40px', textAlign: 'center' }}>
        <div style={{ color: '#8c9196', marginBottom: 12, display: 'flex', justifyContent: 'center' }}>{icon}</div>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: '#1a1a1a', margin: '0 0 6px' }}>{title}</h3>
        <p style={{ fontSize: 14, color: '#6d7175', margin: '0 0 20px', maxWidth: 360, marginInline: 'auto' }}>{description}</p>
        {action}
      </div>
    </Card>
  );
}

function StatCard({ value, label, icon }: { value: string | number; label: string; icon: React.ReactNode }) {
  return (
    <Card>
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ color: '#8c9196' }}>{icon}</span>
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color: '#1a1a1a', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 13, color: '#6d7175', marginTop: 6 }}>{label}</div>
      </div>
    </Card>
  );
}

// ============================================================
// DASHBOARD PAGE
// ============================================================
function DashboardPage({ products, collections, onNavigate, inventoryStats, stripeMode, stripeModeLoading, onToggleStripeMode, mollieMode, mollieModeLoading, onToggleMollieMode }: {
  products: StoredProduct[];
  collections: StoredCollection[];
  onNavigate: (page: 'products' | 'collections' | 'inventory' | 'scrape') => void;
  inventoryStats?: any;
  stripeMode: 'live' | 'test';
  stripeModeLoading: boolean;
  onToggleStripeMode: () => void;
  mollieMode: 'live' | 'test';
  mollieModeLoading: boolean;
  onToggleMollieMode: () => void;
}) {
  const totalVariants = products.reduce((sum, p) => sum + (p.variants?.length || 0), 0);
  const totalImages = products.reduce((sum, p) => sum + (p.images?.length || 0), 0);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Welkom terug</h2>
        <p style={{ fontSize: 14, color: '#6d7175', margin: '4px 0 0' }}>Hier is een overzicht van je productcatalogus.</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard value={products.length} label="Producten" icon={Icons.products} />
        <StatCard value={totalVariants} label="Varianten" icon={Icons.collections} />
        <StatCard value={collections.length} label="Collecties" icon={Icons.collections} />
        <StatCard value={inventoryStats?.totalUnits ?? 0} label="Voorraad stuks" icon={Icons.inventory} />
        {inventoryStats?.lowStockCount > 0 && (
          <StatCard value={inventoryStats.lowStockCount} label="Lage voorraad ⚠️" icon={Icons.scrape} />
        )}
      </div>

      {/* Mollie Mode Toggle */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: '20px' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px' }}>Mollie Checkout Modus</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                Huidige modus: <strong style={{ color: mollieMode === 'live' ? '#1a7f37' : '#916a00' }}>
                  {mollieMode === 'live' ? 'LIVE' : 'TEST'}
                </strong>
              </div>
              <div style={{ fontSize: 12, color: '#6d7175' }}>
                {mollieMode === 'live'
                  ? 'Checkouts worden verwerkt met live Mollie keys'
                  : 'Checkouts worden verwerkt met test Mollie keys'}
              </div>
            </div>
            <button
              onClick={onToggleMollieMode}
              disabled={mollieModeLoading}
              style={{
                padding: '8px 20px',
                background: mollieMode === 'live' ? '#fff5e6' : '#e4f5e9',
                border: `1px solid ${mollieMode === 'live' ? '#ffd89e' : '#a8d5ba'}`,
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                color: mollieMode === 'live' ? '#916a00' : '#1a7f37',
                cursor: mollieModeLoading ? 'not-allowed' : 'pointer',
                opacity: mollieModeLoading ? 0.6 : 1,
                transition: 'all 0.15s',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
              onMouseEnter={e => {
                if (!mollieModeLoading) {
                  (e.target as HTMLElement).style.opacity = '0.8';
                }
              }}
              onMouseLeave={e => {
                if (!mollieModeLoading) {
                  (e.target as HTMLElement).style.opacity = '1';
                }
              }}
            >
              {mollieModeLoading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 14, height: 14,
                    border: '2px solid currentColor',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'admin-spin 0.6s linear infinite',
                  }} />
                  Wisselen...
                </span>
              ) : (
                <span>Schakel naar {mollieMode === 'live' ? 'TEST' : 'LIVE'}</span>
              )}
            </button>
          </div>
        </div>
      </Card>

      {/* Stripe Mode Toggle */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: '20px' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px' }}>Stripe Checkout Modus (legacy)</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                Huidige modus: <strong style={{ color: stripeMode === 'live' ? '#1a7f37' : '#916a00' }}>
                  {stripeMode === 'live' ? 'LIVE' : 'TEST'}
                </strong>
              </div>
              <div style={{ fontSize: 12, color: '#6d7175' }}>
                {stripeMode === 'live' 
                  ? 'Checkouts worden verwerkt met live Stripe keys' 
                  : 'Checkouts worden verwerkt met test Stripe keys'}
              </div>
            </div>
            <button
              onClick={onToggleStripeMode}
              disabled={stripeModeLoading}
              style={{
                padding: '8px 20px',
                background: stripeMode === 'live' ? '#fff5e6' : '#e4f5e9',
                border: `1px solid ${stripeMode === 'live' ? '#ffd89e' : '#a8d5ba'}`,
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                color: stripeMode === 'live' ? '#916a00' : '#1a7f37',
                cursor: stripeModeLoading ? 'not-allowed' : 'pointer',
                opacity: stripeModeLoading ? 0.6 : 1,
                transition: 'all 0.15s',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
              onMouseEnter={e => {
                if (!stripeModeLoading) {
                  (e.target as HTMLElement).style.opacity = '0.8';
                }
              }}
              onMouseLeave={e => {
                if (!stripeModeLoading) {
                  (e.target as HTMLElement).style.opacity = '1';
                }
              }}
            >
              {stripeModeLoading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 14, height: 14,
                    border: '2px solid currentColor',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'admin-spin 0.6s linear infinite',
                  }} />
                  Wisselen...
                </span>
              ) : (
                <span>Schakel naar {stripeMode === 'live' ? 'TEST' : 'LIVE'}</span>
              )}
            </button>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <Card>
        <div style={{ padding: '20px' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px' }}>Snelle acties</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[
              { label: 'Bekijk producten', page: 'products' as const },
              { label: 'Voorraadbeheer', page: 'inventory' as const },
              { label: 'Bekijk collecties', page: 'collections' as const },
              { label: 'Importeer van Shopify', page: 'scrape' as const },
            ].map(action => (
              <button
                key={action.label}
                onClick={() => onNavigate(action.page)}
                style={{
                  padding: '8px 16px',
                  background: '#f6f6f7',
                  border: '1px solid #e1e3e5',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 500,
                  color: '#1a1a1a',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s',
                }}
                onMouseEnter={e => { (e.target as HTMLElement).style.background = '#e1e3e5'; }}
                onMouseLeave={e => { (e.target as HTMLElement).style.background = '#f6f6f7'; }}
              >
                {action.label}
                {Icons.chevronRight}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Recent Products */}
      {products.length > 0 && (
        <Card style={{ marginTop: 16 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f2f3', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Producten</h3>
            <button
              onClick={() => onNavigate('products')}
              style={{ background: 'none', border: 'none', fontSize: 13, color: '#2c6ecb', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}
            >
              Alles bekijken {Icons.chevronRight}
            </button>
          </div>
          {products.slice(0, 5).map(product => (
            <div
              key={product.id}
              onClick={() => { window.location.href = `/admin/products/${product.id}`; }}
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 20px', borderBottom: '1px solid #f6f6f7',
                cursor: 'pointer', transition: 'background 0.1s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fafbfb'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'white'; }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: 8, background: '#f6f6f7',
                overflow: 'hidden', flexShrink: 0,
              }}              >
                {getProductThumb(product) ? (
                  <img src={getProductThumb(product)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>📦</div>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#2c6ecb' }}>{product.name}</div>
                <div style={{ fontSize: 12, color: '#8c9196' }}>{product.variants?.length || 0} varianten</div>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a' }}>
                €{product.price.toFixed(2)}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

// ============================================================
// PRODUCTS PAGE
// ============================================================
function ProductsPage({ products, loading, searchQuery, setSearchQuery, onSearch, onDelete, deleteConfirm, setDeleteConfirm, onNavigate }: {
  products: StoredProduct[];
  loading: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSearch: () => void;
  onDelete: (id: string) => void;
  deleteConfirm: string | null;
  setDeleteConfirm: (id: string | null) => void;
  onNavigate: (page: 'scrape') => void;
}) {
  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Producten</h2>
      </div>

      {/* Search Bar */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#8c9196' }}>
              {Icons.search}
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && onSearch()}
              placeholder="Zoek producten..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 38px',
                border: '1px solid #c9cccf',
                borderRadius: 8,
                fontSize: 14,
                outline: 'none',
                background: 'white',
                color: '#1a1a1a',
              }}
            />
          </div>
          <button
            onClick={onSearch}
            style={{
              padding: '8px 16px',
              background: '#f6f6f7',
              border: '1px solid #c9cccf',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 500,
              color: '#1a1a1a',
            }}
          >
            Zoeken
          </button>
        </div>
      </Card>

      {products.length === 0 ? (
        <EmptyState
          icon={Icons.products}
          title="Geen producten"
          description="Importeer producten van Shopify of voeg ze handmatig toe."
          action={
            <button
              onClick={() => onNavigate('scrape')}
              style={{
                padding: '8px 20px', background: '#1a1a1a', color: 'white',
                border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
              }}
            >
              Importeren van Shopify
            </button>
          }
        />
      ) : (
        <Card>
          {/* Table Header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '48px 1fr 100px 100px 100px 80px',
            padding: '10px 20px', borderBottom: '1px solid #e1e3e5',
            fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}>
            <span></span>
            <span>Product</span>
            <span>Status</span>
            <span>Voorraad</span>
            <span style={{ textAlign: 'right' }}>Prijs</span>
            <span></span>
          </div>

          {/* Product Rows */}
          {products.map(product => (
            <div
              key={product.id}
              onClick={(e) => {
                // Don't navigate if clicking delete button
                if ((e.target as HTMLElement).closest('[data-action="delete"]')) return;
                window.location.href = `/admin/products/${product.id}`;
              }}
              style={{
                display: 'grid', gridTemplateColumns: '48px 1fr 100px 100px 100px 80px',
                padding: '12px 20px', borderBottom: '1px solid #f6f6f7',
                alignItems: 'center', transition: 'background 0.1s',
                cursor: 'pointer',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fafbfb'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'white'; }}
            >
              {/* Image */}
              <div style={{
                width: 40, height: 40, borderRadius: 8, background: '#f6f6f7',
                overflow: 'hidden', border: '1px solid #e1e3e5',
              }}>
                {getProductThumb(product) ? (
                  <img src={getProductThumb(product)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8c9196', fontSize: 14 }}>📦</div>
                )}
              </div>

              {/* Name & Details */}
              <div style={{ paddingLeft: 12, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#2c6ecb', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {product.name}
                </div>
                <div style={{ fontSize: 12, color: '#8c9196', marginTop: 2 }}>
                  {product.variants?.length || 0} variant{(product.variants?.length || 0) !== 1 ? 'en' : ''} · {product.images?.length || 0} afbeelding{(product.images?.length || 0) !== 1 ? 'en' : ''}
                </div>
              </div>

              {/* Status */}
              <div>
                <Badge variant={product.stock > 0 ? 'success' : 'warning'}>
                  {product.stock > 0 ? 'Actief' : 'Concept'}
                </Badge>
              </div>

              {/* Stock */}
              <div style={{ fontSize: 14, color: '#1a1a1a' }}>
                {product.stock} op voorraad
              </div>

              {/* Price */}
              <div style={{ textAlign: 'right' }}>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <div style={{ fontSize: 11, color: '#8c9196', textDecoration: 'line-through' }}>
                    €{product.compareAtPrice.toFixed(2)}
                  </div>
                )}
                <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a' }}>
                  €{product.price.toFixed(2)}
                </div>
              </div>

              {/* Actions */}
              <div data-action="delete" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                {deleteConfirm === product.id ? (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      onClick={() => onDelete(product.id)}
                      style={{
                        padding: '4px 10px', background: '#e51c00', color: 'white',
                        border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 500,
                      }}
                    >
                      Ja
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(null)}
                      style={{
                        padding: '4px 10px', background: '#f1f2f3', color: '#1a1a1a',
                        border: 'none', borderRadius: 6, fontSize: 12,
                      }}
                    >
                      Nee
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDeleteConfirm(product.id)}
                    style={{
                      background: 'none', border: 'none', color: '#8c9196',
                      padding: 6, borderRadius: 6, display: 'flex',
                      transition: 'color 0.15s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#e51c00'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#8c9196'; }}
                  >
                    {Icons.trash}
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Footer */}
          <div style={{ padding: '12px 20px', fontSize: 13, color: '#8c9196', borderTop: '1px solid #f1f2f3' }}>
            {products.length} product{products.length !== 1 ? 'en' : ''} weergegeven
          </div>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// COLLECTIONS PAGE
// ============================================================
function CollectionsPage({ collections, loading, onRefresh, products }: {
  collections: StoredCollection[];
  loading: boolean;
  onRefresh: () => void;
  products: StoredProduct[];
}) {
  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Collecties</h2>
        <button
          onClick={onRefresh}
          style={{
            padding: '8px 16px', background: '#f6f6f7', border: '1px solid #c9cccf',
            borderRadius: 8, fontSize: 13, fontWeight: 500, color: '#1a1a1a',
          }}
        >
          Ververs
        </button>
      </div>

      {collections.length === 0 ? (
        <EmptyState
          icon={Icons.collections}
          title="Geen collecties"
          description="Importeer collecties via de Importeren pagina."
        />
      ) : (
        <Card>
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 150px 120px',
            padding: '10px 20px', borderBottom: '1px solid #e1e3e5',
            fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}>
            <span>Collectie</span>
            <span>Handle</span>
            <span style={{ textAlign: 'right' }}>Producten</span>
          </div>

          {collections.map(col => (
            <div
              key={col.id}
              style={{
                display: 'grid', gridTemplateColumns: '1fr 150px 120px',
                padding: '14px 20px', borderBottom: '1px solid #f6f6f7',
                alignItems: 'center',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fafbfb'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'white'; }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{col.title}</div>
                {col.description && (
                  <div style={{ fontSize: 12, color: '#8c9196', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 400 }}>
                    {col.description}
                  </div>
                )}
              </div>
              <div style={{ fontSize: 13, color: '#6d7175' }}>/{col.handle}</div>
              <div style={{ textAlign: 'right', fontSize: 14, color: '#1a1a1a', fontWeight: 500 }}>
                {col.productIds?.length || 0}
              </div>
            </div>
          ))}

          <div style={{ padding: '12px 20px', fontSize: 13, color: '#8c9196' }}>
            {collections.length} collectie{collections.length !== 1 ? 's' : ''}
          </div>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// SCRAPE / IMPORT PAGE
// ============================================================
// ============================================================
// ORDERS PAGE
// ============================================================
function OrdersPage({ orders, stats, loading, onRefresh, secret }: {
  orders: any[];
  stats: any;
  loading: boolean;
  onRefresh: () => void;
  secret: string;
}) {
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [markPaidConfirmId, setMarkPaidConfirmId] = useState<string | null>(null);
  const [markPaidLoading, setMarkPaidLoading] = useState(false);

  // Bulk selection
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

  const allSelected = orders.length > 0 && selectedOrders.size === orders.length;
  const someSelected = selectedOrders.size > 0;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedOrders(new Set());
    } else {
      setSelectedOrders(new Set(orders.map((o: any) => o.id)));
    }
  };

  const toggleSelectOrder = (orderId: string) => {
    setSelectedOrders(prev => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  const handleDeleteOrder = async (orderId: string) => {
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/orders?id=${encodeURIComponent(orderId)}&secret=${encodeURIComponent(secret)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        setDeleteConfirmId(null);
        setExpandedOrder(null);
        onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedOrders.size === 0) return;
    setBulkDeleteLoading(true);
    try {
      const res = await fetch(`/api/admin/orders?secret=${encodeURIComponent(secret)}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selectedOrders) }),
      });
      const data = await res.json();
      if (data.success) {
        setSelectedOrders(new Set());
        setBulkDeleteConfirm(false);
        setExpandedOrder(null);
        onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  // Het bedrag bij levering is ontvangen: order wordt volledig betaald.
  const handleMarkDeliveryPaid = async (orderId: string) => {
    setMarkPaidLoading(true);
    try {
      const res = await fetch(`/api/admin/orders?id=${encodeURIComponent(orderId)}&secret=${encodeURIComponent(secret)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_delivery_paid' }),
      });
      const data = await res.json();
      if (data.success) {
        setMarkPaidConfirmId(null);
        onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setMarkPaidLoading(false);
    }
  };

  if (loading) return <Spinner />;

  const paymentMethodLabel = (method?: string) => (method === 'on_delivery' ? 'Bij levering' : method || '—');

  // Bedrag dat nog openstaat voor bij levering (0 als er niets openstaat).
  const openOnDelivery = (order: any): number =>
    order.status === 'deposit_paid' || order.status === 'on_delivery' ? order.amountDueOnDelivery || 0 : 0;

  const statusLabel = (status: string) => {
    switch (status) {
      case 'paid': return { text: 'Betaald', variant: 'success' as const };
      case 'deposit_paid': return { text: 'Aanbetaald', variant: 'info' as const };
      case 'on_delivery': return { text: 'Bij levering', variant: 'warning' as const };
      case 'pending': return { text: 'In afwachting', variant: 'warning' as const };
      case 'failed': return { text: 'Mislukt', variant: 'default' as const };
      case 'canceled': return { text: 'Geannuleerd', variant: 'default' as const };
      case 'expired': return { text: 'Verlopen', variant: 'default' as const };
      case 'refunded': return { text: 'Terugbetaald', variant: 'info' as const };
      default: return { text: status, variant: 'default' as const };
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Bestellingen</h2>
        <button
          onClick={onRefresh}
          style={{
            padding: '8px 16px', background: '#f6f6f7', border: '1px solid #c9cccf',
            borderRadius: 8, fontSize: 13, fontWeight: 500, color: '#1a1a1a',
          }}
        >
          Ververs
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
          <StatCard value={stats.total} label="Totaal bestellingen" icon={Icons.store} />
          <StatCard value={stats.paid} label="Betaald" icon={Icons.check} />
          <StatCard value={stats.pending} label="In afwachting" icon={Icons.scrape} />
          <StatCard value={`€${stats.revenue?.toFixed(2) || '0.00'}`} label="Omzet (ontvangen)" icon={Icons.products} />
          {stats.awaitingDelivery > 0 && (
            <StatCard
              value={`€${stats.openOnDelivery?.toFixed(2) || '0.00'}`}
              label={`Open bij levering (${stats.awaitingDelivery})`}
              icon={Icons.store}
            />
          )}
        </div>
      )}

      {/* Voorraad: de telling min de bevestigde bestellingen sindsdien */}
      {stats?.stock && (
        <div style={{ background: '#fff', border: '1px solid #e1e3e5', borderRadius: 12, padding: 16, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <strong style={{ fontSize: 14, color: '#1a1a1a' }}>Voorraad DeskPro</strong>
            <span style={{ fontSize: 12, color: '#6d7175' }}>
              Geteld op {new Date(stats.stock.countedAt).toLocaleString('nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}; elke bevestigde bestelling daarna gaat eraf
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[
              ...stats.stock.frames.map((item: any) => ({ ...item, label: `Onderstel ${item.name}` })),
              ...stats.stock.tops.map((item: any) => ({ ...item, label: `Blad ${item.name}` })),
            ].map((item: any) => (
              <div
                key={item.label}
                style={{
                  padding: '8px 12px', borderRadius: 8, fontSize: 13,
                  background: item.left === 0 ? '#fff4f4' : '#f6f6f7',
                  border: `1px solid ${item.left === 0 ? '#fed3d1' : '#e1e3e5'}`,
                  color: item.left === 0 ? '#d72c0d' : '#1a1a1a',
                }}
              >
                {item.label}: <strong>{item.left}</strong> van {item.counted}
              </div>
            ))}
          </div>
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          icon={Icons.store}
          title="Geen bestellingen"
          description="Bestellingen verschijnen hier zodra klanten via de checkout betalen."
        />
      ) : (
        <Card>
          {/* Bulk Action Bar */}
          {someSelected && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 20px',
              background: '#f0f7ff', borderBottom: '1px solid #bfdbfe',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#1a56db' }}>
                  {selectedOrders.size} bestelling{selectedOrders.size !== 1 ? 'en' : ''} geselecteerd
                </span>
                <button
                  onClick={() => setSelectedOrders(new Set())}
                  style={{
                    background: 'none', border: 'none', color: '#6d7175',
                    fontSize: 12, fontWeight: 500, textDecoration: 'underline',
                    padding: '2px 4px',
                  }}
                >
                  Deselecteer alles
                </button>
              </div>
              <div>
                {bulkDeleteConfirm ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 500 }}>
                      {selectedOrders.size} order{selectedOrders.size !== 1 ? 's' : ''} verwijderen?
                    </span>
                    <button
                      onClick={handleBulkDelete}
                      disabled={bulkDeleteLoading}
                      style={{
                        padding: '5px 14px', background: '#dc2626', color: 'white',
                        border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600,
                        opacity: bulkDeleteLoading ? 0.6 : 1,
                      }}
                    >
                      {bulkDeleteLoading ? 'Bezig...' : 'Ja, verwijder alles'}
                    </button>
                    <button
                      onClick={() => setBulkDeleteConfirm(false)}
                      style={{
                        padding: '5px 14px', background: 'white', color: '#1a1a1a',
                        border: '1px solid #c9cccf', borderRadius: 6, fontSize: 12, fontWeight: 500,
                      }}
                    >
                      Annuleren
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setBulkDeleteConfirm(true)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '5px 14px', background: 'white', color: '#dc2626',
                      border: '1px solid #fecaca', borderRadius: 6, fontSize: 12, fontWeight: 600,
                    }}
                  >
                    {Icons.trash}
                    Verwijder selectie
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Table Header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '36px 1fr 140px 100px 100px 120px',
            padding: '10px 20px', borderBottom: '1px solid #e1e3e5',
            fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase',
            letterSpacing: '0.04em', alignItems: 'center',
          }}>
            <span>
              <button
                onClick={toggleSelectAll}
                style={{
                  width: 18, height: 18, borderRadius: 4,
                  border: allSelected ? 'none' : '2px solid #c9cccf',
                  background: allSelected ? '#1a1a1a' : (someSelected ? '#1a1a1a' : 'white'),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', padding: 0, flexShrink: 0,
                }}
              >
                {(allSelected || someSelected) && (
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                    {allSelected ? (
                      <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    ) : (
                      <path d="M3 6h6" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                    )}
                  </svg>
                )}
              </button>
            </span>
            <span>Bestelling</span>
            <span>Datum</span>
            <span>Status</span>
            <span>Betaalmethode</span>
            <span style={{ textAlign: 'right' }}>Totaal</span>
          </div>

          {/* Order Rows */}
          {orders.map((order: any) => {
            const status = statusLabel(order.status);
            const isExpanded = expandedOrder === order.id;
            const isSelected = selectedOrders.has(order.id);
            return (
              <div key={order.id}>
                <div
                  style={{
                    display: 'grid', gridTemplateColumns: '36px 1fr 140px 100px 100px 120px',
                    padding: '14px 20px', borderBottom: isExpanded ? 'none' : '1px solid #f6f6f7',
                    alignItems: 'center',
                    cursor: 'pointer',
                    background: isSelected ? '#f0f7ff' : (isExpanded ? '#fafbfb' : 'white'),
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = isExpanded ? '#fafbfb' : '#fafbfb'; }}
                  onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLElement).style.background = isExpanded ? '#fafbfb' : 'white'; }}
                >
                  {/* Checkbox */}
                  <div onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => toggleSelectOrder(order.id)}
                      style={{
                        width: 18, height: 18, borderRadius: 4,
                        border: isSelected ? 'none' : '2px solid #c9cccf',
                        background: isSelected ? '#1a1a1a' : 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer', padding: 0, flexShrink: 0,
                      }}
                    >
                      {isSelected && (
                        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                          <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Order ID & Customer */}
                  <div onClick={() => setExpandedOrder(isExpanded ? null : order.id)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <svg
                        width="12" height="12" viewBox="0 0 20 20" fill="none"
                        style={{
                          transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                          transition: 'transform 0.2s',
                          flexShrink: 0,
                        }}
                      >
                        <path d="M7.5 15l5-5-5-5" stroke="#8c9196" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a' }}>{order.id}</div>
                    </div>
                    <div style={{ fontSize: 12, color: '#8c9196', marginTop: 2, paddingLeft: 18 }}>
                      {order.shippingInfo?.firstName} {order.shippingInfo?.lastName} · {order.shippingInfo?.email}
                    </div>
                  </div>

                  {/* Date */}
                  <div onClick={() => setExpandedOrder(isExpanded ? null : order.id)} style={{ fontSize: 13, color: '#6d7175' }}>
                    {new Date(order.createdAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })}
                    <div style={{ fontSize: 11, color: '#8c9196' }}>
                      {new Date(order.createdAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  {/* Status */}
                  <div onClick={() => setExpandedOrder(isExpanded ? null : order.id)}>
                    <Badge variant={status.variant}>{status.text}</Badge>
                  </div>

                  {/* Payment Method */}
                  <div onClick={() => setExpandedOrder(isExpanded ? null : order.id)} style={{ fontSize: 13, color: '#6d7175', textTransform: 'capitalize' }}>
                    {paymentMethodLabel(order.paymentMethod)}
                  </div>

                  {/* Total */}
                  <div onClick={() => setExpandedOrder(isExpanded ? null : order.id)} style={{ textAlign: 'right', fontSize: 14, fontWeight: 600, color: '#1a1a1a' }}>
                    €{order.total?.toFixed(2)}
                  </div>
                </div>

                {/* Expanded Detail View */}
                {isExpanded && (
                  <div style={{
                    padding: '0 20px 20px',
                    borderBottom: '1px solid #e1e3e5',
                    background: '#fafbfb',
                  }}>
                    {/* Action bar */}
                    <div style={{
                      display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 12, flexWrap: 'wrap',
                    }}>
                      {/* Bedrag bij levering ontvangen */}
                      {openOnDelivery(order) > 0 && (
                        markPaidConfirmId === order.id ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '8px 14px' }}>
                            <span style={{ fontSize: 13, color: '#15803d', fontWeight: 500 }}>
                              €{openOnDelivery(order).toFixed(2)} ontvangen?
                            </span>
                            <button
                              onClick={() => handleMarkDeliveryPaid(order.id)}
                              disabled={markPaidLoading}
                              style={{
                                padding: '4px 14px', background: '#16a34a', color: 'white',
                                border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600,
                                opacity: markPaidLoading ? 0.6 : 1,
                              }}
                            >
                              {markPaidLoading ? 'Bezig...' : 'Ja, betaald'}
                            </button>
                            <button
                              onClick={() => setMarkPaidConfirmId(null)}
                              style={{
                                padding: '4px 14px', background: '#f1f2f3', color: '#1a1a1a',
                                border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 500,
                              }}
                            >
                              Annuleren
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setMarkPaidConfirmId(order.id)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 6,
                              padding: '6px 14px', background: '#16a34a', color: 'white',
                              border: '1px solid #16a34a', borderRadius: 8, fontSize: 12, fontWeight: 600,
                            }}
                          >
                            <span>Bedrag bij levering ontvangen</span>
                          </button>
                        )
                      )}

                      {/* Download factuur */}
                      <a
                        href={`/api/admin/invoices/${order.id}`}
                        download
                        style={{
                          display: 'flex', alignItems: 'center', gap: 6,
                          padding: '6px 14px', background: 'white', color: '#8c9196',
                          border: '1px solid #e1e3e5', borderRadius: 8, fontSize: 12, fontWeight: 500,
                          textDecoration: 'none', transition: 'all 0.15s',
                        }}
                        onMouseEnter={e => {
                          (e.currentTarget as HTMLElement).style.color = '#1a56db';
                          (e.currentTarget as HTMLElement).style.borderColor = '#93b4f4';
                          (e.currentTarget as HTMLElement).style.background = '#eff6ff';
                        }}
                        onMouseLeave={e => {
                          (e.currentTarget as HTMLElement).style.color = '#8c9196';
                          (e.currentTarget as HTMLElement).style.borderColor = '#e1e3e5';
                          (e.currentTarget as HTMLElement).style.background = 'white';
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        <span>Factuur downloaden</span>
                      </a>

                      {/* Delete order */}
                      {deleteConfirmId === order.id ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff5f5', border: '1px solid #fecaca', borderRadius: 8, padding: '8px 14px' }}>
                          <span style={{ fontSize: 13, color: '#dc2626', fontWeight: 500 }}>Order verwijderen?</span>
                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            disabled={deleteLoading}
                            style={{
                              padding: '4px 14px', background: '#dc2626', color: 'white',
                              border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600,
                              opacity: deleteLoading ? 0.6 : 1,
                            }}
                          >
                            {deleteLoading ? 'Bezig...' : 'Ja, verwijder'}
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(null)}
                            style={{
                              padding: '4px 14px', background: '#f1f2f3', color: '#1a1a1a',
                              border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 500,
                            }}
                          >
                            Annuleren
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirmId(order.id)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '6px 14px', background: 'white', color: '#8c9196',
                            border: '1px solid #e1e3e5', borderRadius: 8, fontSize: 12, fontWeight: 500,
                            transition: 'all 0.15s',
                          }}
                          onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.color = '#dc2626';
                            (e.currentTarget as HTMLElement).style.borderColor = '#fecaca';
                            (e.currentTarget as HTMLElement).style.background = '#fff5f5';
                          }}
                          onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.color = '#8c9196';
                            (e.currentTarget as HTMLElement).style.borderColor = '#e1e3e5';
                            (e.currentTarget as HTMLElement).style.background = 'white';
                          }}
                        >
                          {Icons.trash}
                          <span>Order verwijderen</span>
                        </button>
                      )}
                    </div>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 20,
                      padding: '16px 20px',
                      background: 'white',
                      borderRadius: 10,
                      border: '1px solid #e1e3e5',
                    }}>
                      {/* Klantgegevens */}
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
                          Klantgegevens
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                          {order.shippingInfo?.firstName} {order.shippingInfo?.lastName}
                        </div>
                        <div style={{ fontSize: 13, color: '#6d7175', marginBottom: 2 }}>
                          {order.shippingInfo?.email}
                        </div>
                      </div>

                      {/* Verzendadres */}
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
                          Verzendadres
                        </div>
                        <div style={{ fontSize: 13, color: '#1a1a1a', lineHeight: 1.6 }}>
                          {order.shippingInfo?.address ? (
                            <>
                              <div>{order.shippingInfo.address}</div>
                              <div>{order.shippingInfo.zipCode} {order.shippingInfo.city}</div>
                              <div>{order.shippingInfo.country}</div>
                              {order.shippingInfo.phone && <div>Tel: {order.shippingInfo.phone}</div>}
                            </>
                          ) : (
                            <span style={{ color: '#8c9196', fontStyle: 'italic' }}>Geen adres beschikbaar</span>
                          )}
                        </div>
                      </div>

                      {/* Betalingsdetails */}
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
                          Betalingsdetails
                        </div>
                        <div style={{ fontSize: 13, color: '#1a1a1a', lineHeight: 1.8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#6d7175' }}>Subtotaal</span>
                            <span>€{order.subtotal?.toFixed(2)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#6d7175' }}>Verzending</span>
                            <span>{order.shipping === 0 ? 'Gratis' : `€${order.shipping?.toFixed(2)}`}</span>
                          </div>
                          {order.discount && order.discount > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1a7f37' }}>
                              <span>Korting{order.discountCode ? ` (${order.discountCode})` : ''}</span>
                              <span>-€{order.discount.toFixed(2)}</span>
                            </div>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: '#6d7175' }}>BTW (21%)</span>
                            <span>€{order.tax?.toFixed(2)}</span>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, borderTop: '1px solid #e1e3e5', paddingTop: 4, marginTop: 4 }}>
                            <span>Totaal</span>
                            <span>€{order.total?.toFixed(2)}</span>
                          </div>
                          {order.paymentPlan === 'deposit' && (
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span style={{ color: '#6d7175' }}>
                                Aanbetaling{order.depositPaidAt ? ' (ontvangen)' : ' (nog niet betaald)'}
                              </span>
                              <span>€{(order.amountDueNow || 0).toFixed(2)}</span>
                            </div>
                          )}
                          {(order.paymentPlan === 'deposit' || order.paymentPlan === 'on_delivery') && (
                            <div style={{
                              display: 'flex', justifyContent: 'space-between', fontWeight: 600,
                              color: order.deliveryPaidAt ? '#1a7f37' : '#b45309',
                            }}>
                              <span>{order.deliveryPaidAt ? 'Bij levering ontvangen' : 'Open bij levering'}</span>
                              <span>€{(order.amountDueOnDelivery || 0).toFixed(2)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Referral Source */}
                    {order.referralSource && (
                      <div style={{ marginTop: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 8 }}>
                          Gevonden via
                        </div>
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 14px',
                          borderRadius: 8,
                          fontSize: 13,
                          fontWeight: 600,
                          background: order.referralSource === 'Google' ? '#e8f0fe' :
                                     order.referralSource === 'Facebook' ? '#e8e0f4' : '#e6f4ea',
                          color: order.referralSource === 'Google' ? '#1a73e8' :
                                order.referralSource === 'Facebook' ? '#7c3aed' : '#1a7f37',
                        }}>
                          {order.referralSource === 'Google' && '🔍'}
                          {order.referralSource === 'Facebook' && '👍'}
                          {order.referralSource === 'Via via' && '👥'}
                          {' '}{order.referralSource}
                        </div>
                      </div>
                    )}

                    {/* Producten */}
                    {order.lineItems && order.lineItems.length > 0 && (
                      <div style={{
                        marginTop: 12,
                        background: 'white',
                        borderRadius: 10,
                        border: '1px solid #e1e3e5',
                        overflow: 'hidden',
                      }}>
                        <div style={{ padding: '12px 16px', borderBottom: '1px solid #e1e3e5' }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            Producten ({order.lineItems.length})
                          </div>
                        </div>
                        {order.lineItems.map((item: any, i: number) => (
                          <div key={i} style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            padding: '10px 16px',
                            borderBottom: i < order.lineItems.length - 1 ? '1px solid #f6f6f7' : 'none',
                          }}>
                            {item.productImage && (
                              <div style={{
                                width: 40, height: 40, borderRadius: 6, overflow: 'hidden',
                                background: '#f6f6f7', flexShrink: 0, border: '1px solid #e1e3e5',
                              }}>
                                <img src={item.productImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              </div>
                            )}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a' }}>
                                {item.name || item.title || item.productName || '—'}
                              </div>
                              {item.variantTitle && item.variantTitle !== 'Default Title' && (
                                <div style={{ fontSize: 12, color: '#8c9196' }}>{item.variantTitle}</div>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#6d7175', textAlign: 'right', flexShrink: 0 }}>
                              <div>{item.quantity}× €{(item.unitPrice || 0).toFixed(2)}</div>
                              <div style={{ fontWeight: 600, color: '#1a1a1a' }}>€{(item.totalPrice || (item.unitPrice || 0) * (item.quantity || 1)).toFixed(2)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div style={{ padding: '12px 20px', fontSize: 13, color: '#8c9196' }}>
            {orders.length} bestelling{orders.length !== 1 ? 'en' : ''}
          </div>
        </Card>
      )}
    </div>
  );
}

// ============================================================
// SCRAPE / IMPORT PAGE
// ============================================================
function ScrapePage({ isScraping, scrapeResult, scrapeError, onScrape }: {
  isScraping: boolean;
  scrapeResult: ScrapeResult | null;
  scrapeError: string;
  onScrape: () => void;
}) {
  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Importeren van Shopify</h2>
        <p style={{ fontSize: 14, color: '#6d7175', margin: '4px 0 0' }}>
          Importeer alle producten en collecties van je Shopify store naar je eigen backend.
        </p>
      </div>

      <Card>
        <div style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{
              width: 40, height: 40, background: '#f6f6f7', borderRadius: 10,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {Icons.scrape}
            </div>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Shopify Storefront Scraper</h3>
              <p style={{ fontSize: 13, color: '#8c9196', margin: '2px 0 0' }}>Bron: shaa16-zi.myshopify.com</p>
            </div>
          </div>

          {/* What gets imported */}
          <div style={{
            background: '#f6f6f7', borderRadius: 10, padding: '16px 20px', marginBottom: 20,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a', marginBottom: 10 }}>Wat wordt geïmporteerd:</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '6px 20px' }}>
              {[
                'Product details', 'Alle varianten', 'Afbeeldingen', 'Video & media',
                'Prijzen & kortingen', 'SEO data', 'Collecties', 'Metafields',
                'Add-ons', 'Opties (kleur, maat)', 'SKU & gewicht', 'Tags & categorieën',
              ].map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#1a1a1a' }}>
                  <span style={{ color: '#1a7f37' }}>{Icons.check}</span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={onScrape}
            disabled={isScraping}
            style={{
              padding: '10px 24px',
              background: isScraping ? '#8c9196' : '#1a1a1a',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              opacity: isScraping ? 0.7 : 1,
            }}
          >
            {isScraping ? (
              <>
                <div style={{
                  width: 16, height: 16,
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: 'white',
                  borderRadius: '50%',
                  animation: 'admin-spin 0.6s linear infinite',
                }} />
                Bezig met importeren...
              </>
            ) : (
              'Start import'
            )}
          </button>
        </div>
      </Card>

      {/* Error */}
      {scrapeError && (
        <Card style={{ marginTop: 16, borderColor: '#fdd' }}>
          <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ width: 20, height: 20, background: '#fce4e4', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
              <span style={{ color: '#e51c00', fontSize: 12, fontWeight: 700 }}>!</span>
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#e51c00' }}>Import mislukt</div>
              <div style={{ fontSize: 13, color: '#6d7175', marginTop: 2 }}>{scrapeError}</div>
            </div>
          </div>
        </Card>
      )}

      {/* Results */}
      {scrapeResult && (
        <div style={{ marginTop: 16 }}>
          {/* Success Banner */}
          <Card style={{ borderColor: '#c8e6c9', marginBottom: 16 }}>
            <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 32, height: 32, background: '#e4f5e9', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ color: '#1a7f37' }}>{Icons.check}</span>
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#1a7f37' }}>Import voltooid</div>
                <div style={{ fontSize: 13, color: '#6d7175' }}>{scrapeResult.message}</div>
              </div>
            </div>
          </Card>

          {/* Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 16 }}>
            <StatCard value={scrapeResult.summary.productsScraped} label="Producten gevonden" icon={Icons.products} />
            <StatCard value={scrapeResult.summary.productsSaved} label="Producten opgeslagen" icon={Icons.check} />
            <StatCard value={scrapeResult.summary.collectionsSaved} label="Collecties opgeslagen" icon={Icons.collections} />
          </div>

          {/* Imported Products */}
          <Card>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e1e3e5' }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Geïmporteerde producten</h3>
            </div>
            {scrapeResult.products.map(p => (
              <div key={p.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 20px', borderBottom: '1px solid #f6f6f7',
              }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: '#8c9196', marginTop: 1 }}>/{p.handle}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13 }}>
                  <span style={{ color: '#6d7175' }}>€{p.price.toFixed(2)}</span>
                  <Badge variant="default">{p.variants} var.</Badge>
                  <Badge variant="default">{p.images} afb.</Badge>
                  {p.hasAddOns && <Badge variant="info">Add-ons</Badge>}
                </div>
              </div>
            ))}
          </Card>

          {/* Imported Collections */}
          {scrapeResult.collections.length > 0 && (
            <Card style={{ marginTop: 12 }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid #e1e3e5' }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Geïmporteerde collecties</h3>
              </div>
              {scrapeResult.collections.map(c => (
                <div key={c.id} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 20px', borderBottom: '1px solid #f6f6f7',
                }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{c.title}</div>
                  <Badge variant="default">{c.productCount} producten</Badge>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// FEED DESIGN TOOL (Adflow-style)
// ============================================================
interface FeedOverride {
  productId: string;
  customPrice?: number | null;
  customSalePrice?: number | null;
  customImageUrl?: string | null;
  customTitle?: string | null;
  customDescription?: string | null;
  excludeFromFeed?: boolean;
  fbProductCategory?: string | null;
  updatedAt: string;
}

interface FeedSettings {
  globalDiscountPercent: number;
  useCompareAtPrice: boolean;
  squareImageSize: number;
  squareImageBgColor: string;
  feedTitle: string;
  feedDescription: string;
  updatedAt: string;
}

interface DesignElement {
  id: string;
  type: 'price' | 'sale_badge' | 'logo' | 'text' | 'shape' | 'image';
  x: number; y: number;
  width: number; height: number;
  visible: boolean;
  backgroundColor: string;
  textColor: string;
  fontSize: number;
  fontWeight: string;
  fontFamily?: string;
  borderRadius: number;
  opacity: number;
  content?: string;
  imageUrl?: string;
  rotation?: number;
  shape?: 'rectangle' | 'circle' | 'rounded';
  shadow?: boolean;
  shadowColor?: string;
  shadowBlur?: number;
}

interface DesignTemplate {
  id: string;
  name: string;
  canvasSize: number;
  backgroundColor: string;
  imagefit: 'contain' | 'cover' | 'fill';
  imagePadding: number;
  elements: DesignElement[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}


// Template presets (inline for client component)
const TEMPLATE_PRESETS: Record<string, DesignTemplate> = {
  clean: {
    id: 'preset_clean', name: 'Clean & Minimal', canvasSize: 1200, backgroundColor: '#FFFFFF',
    imagefit: 'contain', imagePadding: 8,
    elements: [
      { id: 'price_tag', type: 'price', x: 4, y: 82, width: 40, height: 14, visible: true,
        backgroundColor: '#1a1a1a', textColor: '#FFFFFF', fontSize: 5, fontWeight: '700',
        borderRadius: 8, opacity: 1, content: '€{{price}}', shadow: true, shadowColor: 'rgba(0,0,0,0.15)', shadowBlur: 10 },
      { id: 'sale_badge', type: 'sale_badge', x: 76, y: 4, width: 20, height: 10, visible: true,
        backgroundColor: '#e53e3e', textColor: '#FFFFFF', fontSize: 4, fontWeight: '800',
        borderRadius: 20, opacity: 1, content: '-{{discount}}%', shadow: true, shadowColor: 'rgba(0,0,0,0.2)', shadowBlur: 8 },
    ],
    isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  bold: {
    id: 'preset_bold', name: 'Bold & Modern', canvasSize: 1200, backgroundColor: '#f8f9fa',
    imagefit: 'contain', imagePadding: 5,
    elements: [
      { id: 'bottom_bar', type: 'shape', x: 0, y: 80, width: 100, height: 20, visible: true,
        backgroundColor: '#1a1a1a', textColor: '#FFFFFF', fontSize: 4, fontWeight: '400',
        borderRadius: 0, opacity: 0.9, shape: 'rectangle' },
      { id: 'price_tag', type: 'price', x: 5, y: 84, width: 50, height: 12, visible: true,
        backgroundColor: 'transparent', textColor: '#FFFFFF', fontSize: 6, fontWeight: '800',
        borderRadius: 0, opacity: 1, content: '€{{price}}' },
      { id: 'sale_badge', type: 'sale_badge', x: 60, y: 84, width: 35, height: 12, visible: true,
        backgroundColor: '#e53e3e', textColor: '#FFFFFF', fontSize: 4.5, fontWeight: '800',
        borderRadius: 6, opacity: 1, content: 'SALE -{{discount}}%' },
    ],
    isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  elegant: {
    id: 'preset_elegant', name: 'Elegant & Luxe', canvasSize: 1200, backgroundColor: '#f5f0eb',
    imagefit: 'contain', imagePadding: 10,
    elements: [
      { id: 'price_tag', type: 'price', x: 5, y: 5, width: 35, height: 10, visible: true,
        backgroundColor: 'rgba(255,255,255,0.95)', textColor: '#1a1a1a', fontSize: 5, fontWeight: '600',
        borderRadius: 4, opacity: 1, content: '€{{price}}', shadow: true, shadowColor: 'rgba(0,0,0,0.08)', shadowBlur: 12 },
      { id: 'sale_badge', type: 'sale_badge', x: 70, y: 5, width: 25, height: 8, visible: true,
        backgroundColor: '#b8860b', textColor: '#FFFFFF', fontSize: 3.5, fontWeight: '700',
        borderRadius: 4, opacity: 1, content: '-{{discount}}%' },
      { id: 'brand_text', type: 'text', x: 5, y: 90, width: 30, height: 6, visible: true,
        backgroundColor: 'transparent', textColor: 'rgba(0,0,0,0.4)', fontSize: 3, fontWeight: '600',
        borderRadius: 0, opacity: 1, content: 'Wasplek' },
    ],
    isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
  sale: {
    id: 'preset_sale', name: 'Mega Sale', canvasSize: 1200, backgroundColor: '#fff5f5',
    imagefit: 'contain', imagePadding: 8,
    elements: [
      { id: 'sale_banner', type: 'shape', x: 0, y: 0, width: 100, height: 12, visible: true,
        backgroundColor: '#e53e3e', textColor: '#FFFFFF', fontSize: 4, fontWeight: '400',
        borderRadius: 0, opacity: 1, shape: 'rectangle' },
      { id: 'sale_text', type: 'text', x: 5, y: 1.5, width: 90, height: 9, visible: true,
        backgroundColor: 'transparent', textColor: '#FFFFFF', fontSize: 5, fontWeight: '900',
        borderRadius: 0, opacity: 1, content: 'SALE' },
      { id: 'price_tag', type: 'price', x: 4, y: 82, width: 45, height: 14, visible: true,
        backgroundColor: '#1a1a1a', textColor: '#FFFFFF', fontSize: 6, fontWeight: '800',
        borderRadius: 10, opacity: 1, content: '€{{sale_price}}', shadow: true, shadowColor: 'rgba(0,0,0,0.3)', shadowBlur: 12 },
      { id: 'old_price', type: 'text', x: 52, y: 85, width: 25, height: 8, visible: true,
        backgroundColor: 'transparent', textColor: '#999999', fontSize: 3.5, fontWeight: '500',
        borderRadius: 0, opacity: 1, content: '€{{price}}' },
      { id: 'sale_badge', type: 'sale_badge', x: 78, y: 84, width: 18, height: 10, visible: true,
        backgroundColor: '#e53e3e', textColor: '#FFFFFF', fontSize: 4, fontWeight: '900',
        borderRadius: 50, opacity: 1, content: '-{{discount}}%' },
    ],
    isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  },
};

function FeedEditorPage({ products, secret }: { products: StoredProduct[]; secret: string }) {
  // Data state
  const [overrides, setOverrides] = useState<FeedOverride[]>([]);
  const [settings, setSettings] = useState<FeedSettings>({
    globalDiscountPercent: 0, useCompareAtPrice: true, squareImageSize: 1200,
    squareImageBgColor: '#FFFFFF', feedTitle: 'Wasplek - Wasmachinekasten',
    feedDescription: 'Wasmachinekasten voor wasmachine en droger: naast elkaar, gestapeld of los. Met 10 jaar garantie.',
    updatedAt: new Date().toISOString(),
  });
  const [template, setTemplate] = useState<DesignTemplate>({ ...TEMPLATE_PRESETS.clean });

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'design' | 'products' | 'settings' | 'preview'>('design');
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [selectedProductIdx, setSelectedProductIdx] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingProduct, setEditingProduct] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editSalePrice, setEditSalePrice] = useState('');
  const [editExclude, setEditExclude] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const canvasRef = useCallback((node: HTMLDivElement | null) => { canvasNodeRef.current = node; }, []);
  const canvasNodeRef = React.useRef<HTMLDivElement | null>(null);

  // Load data
  const loadFeedData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/feed-overrides?secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success) {
        setOverrides(data.overrides || []);
        if (data.settings) setSettings(data.settings);
        if (data.designTemplate) setTemplate(data.designTemplate);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [secret]);

  useEffect(() => { loadFeedData(); }, [loadFeedData]);

  // Helpers
  const getOverride = (pid: string) => overrides.find(o => o.productId === pid);

  const getDisplayPrices = (product: StoredProduct) => {
    const override = getOverride(product.id);
    let price = override?.customPrice ?? product.price;
    let salePrice: number | null = override?.customSalePrice ?? null;
    if (!salePrice && !override?.customSalePrice) {
      if (settings.useCompareAtPrice && product.compareAtPrice && product.compareAtPrice > price) {
        salePrice = price; price = product.compareAtPrice;
      } else if (settings.globalDiscountPercent > 0) {
        salePrice = Math.round(price * (1 - settings.globalDiscountPercent / 100) * 100) / 100;
      }
    }
    return { price, salePrice };
  };

  const currentProduct = products[selectedProductIdx] || products[0];
  const currentPrices = currentProduct ? getDisplayPrices(currentProduct) : { price: 299, salePrice: null };
  const currentDiscount = currentPrices.salePrice
    ? Math.round(((currentPrices.price - currentPrices.salePrice) / currentPrices.price) * 100)
    : 0;

  // Replace template vars for display
  const replaceVars = (text: string) => {
    return text
      .replace('{{price}}', currentPrices.price.toFixed(0))
      .replace('{{sale_price}}', (currentPrices.salePrice || currentPrices.price).toFixed(0))
      .replace('{{discount}}', currentDiscount.toString());
  };

  // Save template + render all images client-side
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState('');

  // Render a single product image on Canvas with design overlays
  const renderImageOnCanvas = async (
    imgSrc: string, canvasSize: number, tmpl: DesignTemplate,
    price: number, salePrice: number | null, discount: number
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvasSize;
      canvas.height = canvasSize;
      const ctx = canvas.getContext('2d')!;

      // Background
      ctx.fillStyle = tmpl.backgroundColor || '#FFFFFF';
      ctx.fillRect(0, 0, canvasSize, canvasSize);

      // Load product image
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        // Draw product image with padding and fit mode
        const pad = canvasSize * (tmpl.imagePadding || 0) / 100;
        const area = canvasSize - pad * 2;
        const fit = tmpl.imagefit || 'contain';
        let scale: number;
        if (fit === 'cover' || fit === 'fill') {
          // fill/cover: scale to fill area, preserve aspect ratio (crop overflow)
          scale = Math.max(area / img.width, area / img.height);
        } else {
          // contain: fit within area, preserve aspect ratio
          scale = Math.min(area / img.width, area / img.height);
        }
        if (scale > 0) {
          const w = img.width * scale;
          const h = img.height * scale;
          const x = pad + (area - w) / 2;
          const y = pad + (area - h) / 2;
          ctx.drawImage(img, x, y, w, h);
        }

        // Draw design elements
        for (const el of tmpl.elements.filter(e => e.visible)) {
          if (el.type === 'sale_badge' && discount === 0) continue;
          if (el.type === 'image') continue; // Skip image overlays for simplicity

          const ex = canvasSize * el.x / 100;
          const ey = canvasSize * el.y / 100;
          const ew = canvasSize * el.width / 100;
          const eh = canvasSize * el.height / 100;
          const fs = canvasSize * el.fontSize / 100;

          ctx.save();
          if (el.rotation) {
            ctx.translate(ex + ew / 2, ey + eh / 2);
            ctx.rotate((el.rotation * Math.PI) / 180);
            ctx.translate(-(ex + ew / 2), -(ey + eh / 2));
          }
          ctx.globalAlpha = el.opacity;

          // Background rect
          if (el.backgroundColor && el.backgroundColor !== 'transparent') {
            ctx.fillStyle = el.backgroundColor;
            const r = Math.min(ew, eh) * el.borderRadius / 100;
            roundRect(ctx, ex, ey, ew, eh, r);
            ctx.fill();
          }

          // Text
          if (el.type !== 'shape') {
            const text = (el.content || '')
              .replace('{{price}}', price.toFixed(0))
              .replace('{{sale_price}}', (salePrice || price).toFixed(0))
              .replace('{{discount}}', discount.toString());

            ctx.fillStyle = el.textColor || '#FFFFFF';
            ctx.font = `${el.fontWeight || '700'} ${fs}px ${el.fontFamily || 'Arial'}, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const isStrike = el.content?.includes('{{price}}') && el.type === 'text' && salePrice;
            ctx.fillText(text, ex + ew / 2, ey + eh / 2);
            if (isStrike) {
              const tw = ctx.measureText(text).width;
              ctx.strokeStyle = el.textColor || '#999';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(ex + ew / 2 - tw / 2, ey + eh / 2);
              ctx.lineTo(ex + ew / 2 + tw / 2, ey + eh / 2);
              ctx.stroke();
            }
          }
          ctx.restore();
        }

        // Now draw image overlay elements (PNG overlays)
        const imageEls = tmpl.elements.filter(e => e.visible && e.type === 'image' && e.imageUrl);
        if (imageEls.length === 0) {
          resolve(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]);
          return;
        }

        let loaded = 0;
        for (const el of imageEls) {
          const oImg = new Image();
          oImg.crossOrigin = 'anonymous';
          oImg.onload = () => {
            ctx.save();
            ctx.globalAlpha = el.opacity;
            const ox = canvasSize * el.x / 100;
            const oy = canvasSize * el.y / 100;
            const ow = canvasSize * el.width / 100;
            const oh = canvasSize * el.height / 100;
            if (el.rotation) {
              ctx.translate(ox + ow / 2, oy + oh / 2);
              ctx.rotate((el.rotation * Math.PI) / 180);
              ctx.translate(-(ox + ow / 2), -(oy + oh / 2));
            }
            // object-fit: contain — preserve aspect ratio, center within bounds
            const imgRatio = oImg.naturalWidth / oImg.naturalHeight;
            const boxRatio = ow / oh;
            let drawW, drawH, drawX, drawY;
            if (imgRatio > boxRatio) {
              drawW = ow;
              drawH = ow / imgRatio;
              drawX = ox;
              drawY = oy + (oh - drawH) / 2;
            } else {
              drawH = oh;
              drawW = oh * imgRatio;
              drawX = ox + (ow - drawW) / 2;
              drawY = oy;
            }
            ctx.drawImage(oImg, drawX, drawY, drawW, drawH);
            ctx.restore();
            loaded++;
            if (loaded === imageEls.length) {
              resolve(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]);
            }
          };
          oImg.onerror = () => { loaded++; if (loaded === imageEls.length) resolve(canvas.toDataURL('image/jpeg', 0.9).split(',')[1]); };
          oImg.src = el.imageUrl!.startsWith('http') ? el.imageUrl! : `${window.location.origin}${el.imageUrl}`;
        }
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${imgSrc}`));
      img.src = imgSrc;
    });
  };

  // Helper: rounded rectangle
  function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  const saveTemplate = async () => {
    setSaving(true); setSaveMsg('');
    try {
      // 1) Save the template to Redis
      const res = await fetch(`/api/admin/feed-overrides?secret=${encodeURIComponent(secret)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ designTemplate: template }),
      });
      const data = await res.json();
      if (!data.success) { setSaveMsg('Fout bij opslaan template'); return; }

      setSaveMsg('Template opgeslagen! Afbeeldingen renderen...');
      setRendering(true);

      // 2) Render all product images client-side with Canvas
      const canvasSize = template.canvasSize || 1200;
      const renderedImages: { key: string; base64: string }[] = [];
      let total = 0;

      for (const product of products) {
        const override = getOverride(product.id);
        if (override?.excludeFromFeed) continue;

        const sizeOptionDef = product.options?.find((o: any) => {
          const n = o.name.toLowerCase();
          return n.includes('grootte') || n.includes('size') || n.includes('maat');
        });
        const sizeValues = sizeOptionDef?.values || [];

        if (product.variants && product.variants.length > 0) {
          const smallestPrice = product.variants.find((v: any) => {
            if (!sizeOptionDef || sizeValues.length === 0) return true;
            return v.selectedOptions?.some((so: any) => so.name === sizeOptionDef.name && so.value === sizeValues[0]);
          })?.price || product.price;

          for (const variant of product.variants) {
            total++;
            const variantId = variant.id.split('/').pop() || variant.id;
            const variantKey = variant.sku || variantId;

            let adjustedPrice = smallestPrice;
            if (sizeOptionDef && sizeValues.length > 0) {
              const vs = variant.selectedOptions?.find((so: any) => so.name === sizeOptionDef.name)?.value;
              const si = vs ? sizeValues.indexOf(vs) : 0;
              adjustedPrice = smallestPrice + (Math.max(0, si) * 40);
            }

            let price = override?.customPrice ?? adjustedPrice;
            let salePrice: number | null = override?.customSalePrice ?? null;
            if (!salePrice && !override?.customSalePrice) {
              if (settings.useCompareAtPrice && variant.compareAtPrice && variant.compareAtPrice > price) {
                salePrice = price; price = variant.compareAtPrice;
              } else if (settings.globalDiscountPercent > 0) {
                salePrice = Math.round(price * (1 - settings.globalDiscountPercent / 100) * 100) / 100;
              }
            }
            const discount = salePrice ? Math.round(((price - salePrice) / price) * 100) : 0;

            const imgUrl = getProductImageUrl(product);
            // For DeskOne use variant-specific image
            const variantImgUrl = getVariantImage(variant, product);
            const fullUrl = (() => {
              const u = variantImgUrl;
              if (u.startsWith('http')) return u;
              return `${window.location.origin}${u.startsWith('/') ? '' : '/'}${u}`;
            })();

            setRenderProgress(`${renderedImages.length + 1}/${total}... ${product.name}`);

            try {
              const base64 = await renderImageOnCanvas(fullUrl, canvasSize, template, price, salePrice, discount);
              renderedImages.push({ key: variantKey, base64 });
            } catch (e) {
              console.error(`Failed to render ${variantKey}:`, e);
            }
          }
        } else {
          total++;
          const productKey = `WASPLEK-${product.id}`;
          const dp = getDisplayPrices(product);
          const discount = dp.salePrice ? Math.round(((dp.price - dp.salePrice) / dp.price) * 100) : 0;
          const fullUrl = getProductImageUrl(product);

          setRenderProgress(`${renderedImages.length + 1}/${total}... ${product.name}`);

          try {
            const base64 = await renderImageOnCanvas(
              fullUrl.startsWith('http') ? fullUrl : `${window.location.origin}${fullUrl}`,
              canvasSize, template, dp.price, dp.salePrice, discount
            );
            renderedImages.push({ key: productKey, base64 });
          } catch (e) {
            console.error(`Failed to render ${productKey}:`, e);
          }
        }
      }

      // 3) Upload rendered images to server (in batches to avoid huge payloads)
      setRenderProgress('Uploaden naar server...');
      const batchSize = 5;
      let uploaded = 0;
      for (let i = 0; i < renderedImages.length; i += batchSize) {
        const batch = renderedImages.slice(i, i + batchSize);
        const isFirstBatch = i === 0;
        const uploadRes = await fetch(`/api/admin/render-feed?secret=${encodeURIComponent(secret)}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ images: batch, isFirstBatch }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.success) uploaded += uploadData.rendered;
      }

      setSaveMsg(`✅ ${uploaded} afbeeldingen gerenderd en opgeslagen!`);
      setRenderProgress('');
      setTimeout(() => setSaveMsg(''), 5000);
    } catch (e) {
      console.error(e);
      setSaveMsg('Fout bij opslaan');
    } finally {
      setSaving(false); setRendering(false); setRenderProgress('');
    }
  };

  // Save settings
  const saveSettings = async () => {
    setSaving(true); setSaveMsg('');
    try {
      const res = await fetch(`/api/admin/feed-overrides?secret=${encodeURIComponent(secret)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json();
      if (data.success) { setSaveMsg('Instellingen opgeslagen!'); setTimeout(() => setSaveMsg(''), 2000); }
    } catch { setSaveMsg('Fout bij opslaan'); }
    finally { setSaving(false); }
  };

  // Save override
  const saveOverride = async (productId: string) => {
    setSaving(true);
    try {
      const override: FeedOverride = {
        productId, customPrice: editPrice ? parseFloat(editPrice) : null,
        customSalePrice: editSalePrice ? parseFloat(editSalePrice) : null,
        excludeFromFeed: editExclude, updatedAt: new Date().toISOString(),
      };
      await fetch(`/api/admin/feed-overrides?secret=${encodeURIComponent(secret)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ override }),
      });
      setSaveMsg('Opgeslagen!'); loadFeedData();
      setTimeout(() => { setSaveMsg(''); setEditingProduct(null); }, 1200);
    } catch { setSaveMsg('Fout'); }
    finally { setSaving(false); }
  };

  const deleteOverride = async (productId: string) => {
    await fetch(`/api/admin/feed-overrides?secret=${encodeURIComponent(secret)}&productId=${productId}`, { method: 'DELETE' });
    loadFeedData();
  };

  const startEdit = (pid: string) => {
    const ov = getOverride(pid);
    setEditPrice(ov?.customPrice?.toString() || '');
    setEditSalePrice(ov?.customSalePrice?.toString() || '');
    setEditExclude(ov?.excludeFromFeed || false);
    setEditingProduct(pid);
  };

  // Update element
  const updateElement = (id: string, updates: Partial<DesignElement>) => {
    setTemplate(t => ({
      ...t,
      elements: t.elements.map(el => el.id === id ? { ...el, ...updates } : el),
    }));
  };

  // Add element
  const addElement = (type: DesignElement['type'], imageUrl?: string) => {
    const id = `el_${Date.now()}`;
    const newEl: DesignElement = {
      id, type, x: 10, y: 10,
      width: type === 'image' ? 25 : 30,
      height: type === 'image' ? 25 : 10,
      visible: true,
      backgroundColor: type === 'shape' ? '#1a1a1a' : type === 'image' ? 'transparent' : (type === 'sale_badge' ? '#e53e3e' : '#1a1a1a'),
      textColor: '#FFFFFF', fontSize: 4, fontWeight: '700', borderRadius: type === 'image' ? 0 : 6, opacity: 1,
      content: type === 'price' ? '€{{price}}' : type === 'sale_badge' ? '-{{discount}}%' : type === 'text' ? 'Wasplek' : '',
      imageUrl: type === 'image' ? imageUrl : undefined,
      shape: type === 'shape' ? 'rectangle' : undefined,
    };
    setTemplate(t => ({ ...t, elements: [...t.elements, newEl] }));
    setSelectedElement(id);
  };

  // Upload image for overlay
  const [uploading, setUploading] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/admin/feed-upload?secret=${encodeURIComponent(secret)}`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.url) {
        addElement('image', data.url);
        setSaveMsg('Afbeelding geüpload!');
        setTimeout(() => setSaveMsg(''), 2000);
      } else {
        setSaveMsg(data.error || 'Upload mislukt');
      }
    } catch {
      setSaveMsg('Upload mislukt');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Duplicate element
  const duplicateElement = (id: string) => {
    const el = template.elements.find(e => e.id === id);
    if (!el) return;
    const newId = `el_${Date.now()}`;
    const clone: DesignElement = { ...el, id: newId, x: Math.min(el.x + 5, 90), y: Math.min(el.y + 5, 90) };
    setTemplate(t => ({ ...t, elements: [...t.elements, clone] }));
    setSelectedElement(newId);
  };

  // Delete element
  const deleteElement = (id: string) => {
    setTemplate(t => ({ ...t, elements: t.elements.filter(el => el.id !== id) }));
    if (selectedElement === id) setSelectedElement(null);
  };

  // Resize state: which handle is being dragged
  const [resizing, setResizing] = useState<{ elementId: string; handle: string; startX: number; startY: number; startEl: { x: number; y: number; width: number; height: number } } | null>(null);
  // Rotate state
  const [rotating, setRotating] = useState<{ elementId: string; centerX: number; centerY: number } | null>(null);

  // Handle canvas click for element positioning
  const handleCanvasMouseDown = (e: React.MouseEvent, elementId: string) => {
    e.preventDefault(); e.stopPropagation();
    setSelectedElement(elementId);
    setDragging(elementId);
  };

  // Start resizing from a handle
  const handleResizeStart = (e: React.MouseEvent, elementId: string, handle: string) => {
    e.preventDefault(); e.stopPropagation();
    setSelectedElement(elementId);
    const el = template.elements.find(el => el.id === elementId);
    if (!el || !canvasNodeRef.current) return;
    const rect = canvasNodeRef.current.getBoundingClientRect();
    setResizing({
      elementId, handle,
      startX: ((e.clientX - rect.left) / rect.width) * 100,
      startY: ((e.clientY - rect.top) / rect.height) * 100,
      startEl: { x: el.x, y: el.y, width: el.width, height: el.height },
    });
  };

  // Start rotating from the rotate handle
  const handleRotateStart = (e: React.MouseEvent, elementId: string) => {
    e.preventDefault(); e.stopPropagation();
    setSelectedElement(elementId);
    const el = template.elements.find(el => el.id === elementId);
    if (!el || !canvasNodeRef.current) return;
    const rect = canvasNodeRef.current.getBoundingClientRect();
    setRotating({
      elementId,
      centerX: rect.left + (rect.width * (el.x + el.width / 2) / 100),
      centerY: rect.top + (rect.height * (el.y + el.height / 2) / 100),
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (!canvasNodeRef.current) return;
    const rect = canvasNodeRef.current.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * 100;
    const mouseY = ((e.clientY - rect.top) / rect.height) * 100;

    // Rotating
    if (rotating) {
      const angle = Math.atan2(e.clientY - rotating.centerY, e.clientX - rotating.centerX) * (180 / Math.PI) + 90;
      const snapped = Math.round(angle / 5) * 5; // Snap to 5 degree increments
      updateElement(rotating.elementId, { rotation: ((snapped % 360) + 360) % 360 });
      return;
    }

    // Resizing
    if (resizing) {
      const { elementId, handle, startX, startY, startEl } = resizing;
      const dx = mouseX - startX;
      const dy = mouseY - startY;
      const updates: Partial<{ x: number; y: number; width: number; height: number }> = {};

      // Horizontal
      if (handle.includes('w')) {
        updates.x = Math.max(0, startEl.x + dx);
        updates.width = Math.max(3, startEl.width - dx);
      }
      if (handle.includes('e')) {
        updates.width = Math.max(3, startEl.width + dx);
      }
      // Vertical
      if (handle.includes('n')) {
        updates.y = Math.max(0, startEl.y + dy);
        updates.height = Math.max(3, startEl.height - dy);
      }
      if (handle.includes('s')) {
        updates.height = Math.max(3, startEl.height + dy);
      }

      updateElement(elementId, updates);
      return;
    }

    // Dragging (move)
    if (dragging) {
      const el = template.elements.find(el => el.id === dragging);
      if (el) {
        updateElement(dragging, {
          x: mouseX - el.width / 2,
          y: mouseY - el.height / 2,
        });
      }
    }
  };

  const handleCanvasMouseUp = () => { setDragging(null); setResizing(null); setRotating(null); };

  const selectedEl = selectedElement ? template.elements.find(el => el.id === selectedElement) : null;
  const filteredProducts = products.filter(p => !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.handle.toLowerCase().includes(searchQuery.toLowerCase()));
  const overrideCount = overrides.length;
  const excludedCount = overrides.filter(o => o.excludeFromFeed).length;

  // Product image URL for canvas — use local mapped images
  const getProductImageUrl = (product: StoredProduct) => {
    const mapped = getProductThumb(product);
    if (!mapped) return '';
    if (mapped.startsWith('http')) return mapped;
    return `${SITE.url}${mapped.startsWith('/') ? '' : '/'}${mapped}`;
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Feed Design Tool</h2>
          <p style={{ fontSize: 14, color: '#6d7175', margin: '4px 0 0' }}>
            Ontwerp je product afbeeldingen voor Facebook & Google ads — net als Adflow.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={saveTemplate} disabled={saving} style={{
            padding: '8px 20px', fontSize: 13, fontWeight: 600, background: '#1a1a1a', color: 'white',
            border: 'none', borderRadius: 8, cursor: 'pointer', opacity: saving ? 0.7 : 1,
          }}>
            {rendering ? `🔄 ${renderProgress || 'Renderen...'}` : saving ? 'Opslaan...' : '💾 Design opslaan & renderen'}
          </button>
        </div>
      </div>

      {saveMsg && (
        <div style={{
          padding: '8px 16px', borderRadius: 8, fontSize: 13, marginBottom: 12,
          background: saveMsg.includes('Fout') ? '#fef2f2' : '#f0fdf4',
          color: saveMsg.includes('Fout') ? '#d82c0d' : '#166534',
          border: `1px solid ${saveMsg.includes('Fout') ? '#fecaca' : '#bbf7d0'}`,
        }}>{saveMsg}</div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '1px solid #e1e3e5' }}>
        {([
          { id: 'design' as const, label: '🎨 Design Editor', },
          { id: 'products' as const, label: '💰 Producten & Prijzen' },
          { id: 'settings' as const, label: '⚙️ Instellingen' },
          { id: 'preview' as const, label: '👁️ Preview alle producten' },
        ]).map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            padding: '10px 20px', fontSize: 14, fontWeight: activeTab === tab.id ? 600 : 400,
            color: activeTab === tab.id ? '#1a1a1a' : '#6d7175', background: 'none', border: 'none',
            borderBottom: activeTab === tab.id ? '2px solid #1a1a1a' : '2px solid transparent',
            cursor: 'pointer',
          }}>{tab.label}</button>
        ))}
      </div>

      {/* ==================== DESIGN EDITOR TAB ==================== */}
      {activeTab === 'design' && (
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr 280px', gap: 16, minHeight: 600 }}>
          {/* Left sidebar — Elements */}
          <div>
            <Card>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #e1e3e5' }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Elementen toevoegen</h3>
              </div>
              <div style={{ padding: 12, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {[
                  { type: 'price' as const, label: '💰 Prijs' },
                  { type: 'sale_badge' as const, label: '🏷️ Korting badge' },
                  { type: 'text' as const, label: '✏️ Tekst' },
                  { type: 'shape' as const, label: '⬜ Vorm' },
                ].map(item => (
                  <button key={item.type} onClick={() => addElement(item.type)} style={{
                    padding: '6px 12px', fontSize: 12, background: '#f6f6f7', border: '1px solid #e1e3e5',
                    borderRadius: 6, cursor: 'pointer', color: '#1a1a1a', fontWeight: 500,
                  }}>{item.label}</button>
                ))}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  style={{
                    padding: '6px 12px', fontSize: 12, background: '#e8f0fe', border: '1px solid #93b4e8',
                    borderRadius: 6, cursor: 'pointer', color: '#1a56db', fontWeight: 500,
                    opacity: uploading ? 0.6 : 1,
                  }}
                >
                  {uploading ? '⏳ Uploaden...' : '🖼️ PNG / Afbeelding'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                />
              </div>
            </Card>

            {/* Template presets */}
            <Card style={{ marginTop: 12 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #e1e3e5' }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Templates</h3>
              </div>
              <div style={{ padding: 8 }}>
                {Object.entries(TEMPLATE_PRESETS).map(([key, preset]) => (
                  <button key={key} onClick={() => { setTemplate({ ...preset, id: template.id || preset.id }); setSelectedElement(null); }}
                    style={{
                      display: 'block', width: '100%', padding: '10px 12px', marginBottom: 4, fontSize: 13,
                      background: template.name === preset.name ? '#f0f0ff' : '#fafafa',
                      border: template.name === preset.name ? '2px solid #2c6ecb' : '1px solid #e1e3e5',
                      borderRadius: 8, cursor: 'pointer', textAlign: 'left', color: '#1a1a1a', fontWeight: 500,
                    }}>
                    {preset.name}
                  </button>
                ))}
              </div>
            </Card>

            {/* Element list */}
            <Card style={{ marginTop: 12 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #e1e3e5' }}>
                <h3 style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Lagen</h3>
              </div>
              <div style={{ padding: 4 }}>
                {template.elements.map(el => (
                  <div key={el.id} onClick={() => setSelectedElement(el.id)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12,
                      background: selectedElement === el.id ? '#e8f0fe' : 'transparent',
                      border: selectedElement === el.id ? '1px solid #2c6ecb' : '1px solid transparent',
                      marginBottom: 2,
                    }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ opacity: el.visible ? 1 : 0.3 }}>
                        {el.type === 'price' ? '💰' : el.type === 'sale_badge' ? '🏷️' : el.type === 'text' ? '✏️' : el.type === 'image' ? '🖼️' : '⬜'}
                      </span>
                      <span style={{ color: '#1a1a1a', fontWeight: 500, opacity: el.visible ? 1 : 0.4 }}>
                        {el.content ? el.content.substring(0, 20) : el.type}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button onClick={(e) => { e.stopPropagation(); updateElement(el.id, { visible: !el.visible }); }}
                        style={{ padding: '2px 4px', fontSize: 10, background: 'none', border: 'none', cursor: 'pointer', opacity: 0.6 }}
                        title="Zichtbaarheid">
                        {el.visible ? '👁️' : '🚫'}
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); duplicateElement(el.id); }}
                        style={{ padding: '2px 4px', fontSize: 10, background: 'none', border: 'none', cursor: 'pointer', opacity: 0.6 }}
                        title="Dupliceren">
                        📋
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); deleteElement(el.id); }}
                        style={{ padding: '2px 4px', fontSize: 10, background: 'none', border: 'none', cursor: 'pointer', opacity: 0.6 }}
                        title="Verwijderen">
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Center — Canvas */}
          <div>
            {/* Product selector for preview */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: '#6d7175', fontWeight: 500 }}>Preview product:</span>
              <select value={selectedProductIdx} onChange={e => setSelectedProductIdx(parseInt(e.target.value))}
                style={{ padding: '6px 10px', fontSize: 13, border: '1px solid #c9cccf', borderRadius: 6, flex: 1 }}>
                {products.map((p, i) => (
                  <option key={p.id} value={i}>{p.name} — €{getDisplayPrices(p).price.toFixed(0)}</option>
                ))}
              </select>
            </div>

            {/* Canvas */}
            <div
              ref={canvasRef}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
              onClick={(e) => { if (!dragging && e.target === e.currentTarget) setSelectedElement(null); }}
              style={{
                position: 'relative', width: '100%', paddingBottom: '100%',
                backgroundColor: template.backgroundColor, borderRadius: 12,
                boxShadow: '0 4px 24px rgba(0,0,0,0.12)', overflow: 'hidden',
                cursor: resizing ? `${resizing.handle}-resize` : dragging ? 'grabbing' : 'default',
              }}
            >
              {/* Product image */}
              {currentProduct && (
                <div
                  onClick={(e) => { e.stopPropagation(); }}
                  style={{
                    position: 'absolute', inset: `${template.imagePadding}%`,
                    overflow: 'hidden',
                  }}>
                  <img
                    src={getProductImageUrl(currentProduct)}
                    alt={currentProduct.name}
                    style={{
                      width: '100%', height: '100%',
                      objectFit: template.imagefit === 'fill' ? 'cover' : template.imagefit,
                    }}
                  />
                </div>
              )}

              {/* Design elements overlay */}
              {template.elements.filter(el => el.visible).map(el => {
                const isSelected = selectedElement === el.id;
                // Skip sale badge if no discount
                // In editor: show sale_badge with placeholder if no discount, so user can always see it
                const showPlaceholderDiscount = el.type === 'sale_badge' && currentDiscount === 0;

                const displayText = showPlaceholderDiscount
                  ? (el.content || '').replace('{{discount}}', '20').replace('{{price}}', currentPrices.price.toFixed(0)).replace('{{sale_price}}', Math.round(currentPrices.price * 0.8).toString())
                  : replaceVars(el.content || '');
                const isOldPrice = el.content?.includes('{{price}}') && el.type === 'text' && currentPrices.salePrice;

                return (
                  <div
                    key={el.id}
                    onMouseDown={(e) => handleCanvasMouseDown(e, el.id)}
                    onClick={(e) => { e.stopPropagation(); setSelectedElement(el.id); }}
                    style={{
                      position: 'absolute',
                      left: `${el.x}%`, top: `${el.y}%`,
                      width: `${el.width}%`, height: `${el.height}%`,
                      backgroundColor: el.backgroundColor === 'transparent' ? 'transparent' : el.backgroundColor,
                      borderRadius: `${el.borderRadius}px`,
                      opacity: showPlaceholderDiscount ? el.opacity * 0.6 : el.opacity,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      cursor: 'grab', userSelect: 'none',
                      outline: isSelected ? '2px solid #2c6ecb' : (showPlaceholderDiscount ? '1px dashed #999' : 'none'),
                      outlineOffset: 2,
                      boxShadow: el.shadow ? `0 2px ${el.shadowBlur || 8}px ${el.shadowColor || 'rgba(0,0,0,0.2)'}` : 'none',
                      zIndex: isSelected ? 10 : 1,
                      transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                    }}
                  >
                    {el.type === 'image' && el.imageUrl ? (
                      <img src={el.imageUrl} alt="" style={{
                        width: '100%', height: '100%', objectFit: 'contain',
                        pointerEvents: 'none', borderRadius: `${el.borderRadius}px`,
                      }} />
                    ) : el.type !== 'shape' && (
                      <span style={{
                        color: el.textColor,
                        fontSize: `${el.fontSize * 0.8}vw`,
                        fontWeight: el.fontWeight as any,
                        fontFamily: `${el.fontFamily || 'Montserrat'}, sans-serif`,
                        textDecoration: isOldPrice ? 'line-through' : 'none',
                        whiteSpace: 'nowrap',
                        pointerEvents: 'none',
                      }}>
                        {displayText}
                      </span>
                    )}

                    {/* Resize & rotate handles */}
                    {isSelected && (
                      <>
                        {/* Rotate handle */}
                        <div style={{
                          position: 'absolute', top: -30, left: '50%', transform: 'translateX(-50%)',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 21,
                        }}>
                          <div
                            onMouseDown={(e) => handleRotateStart(e, el.id)}
                            style={{
                              width: 14, height: 14, borderRadius: '50%',
                              background: 'white', border: '2px solid #2c6ecb',
                              cursor: 'grab', boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                            }}
                          />
                          <div style={{ width: 1, height: 12, background: '#2c6ecb' }} />
                        </div>

                        {/* Corner handles */}
                        {(['nw', 'ne', 'sw', 'se'] as const).map(h => (
                          <div key={h}
                            onMouseDown={(e) => handleResizeStart(e, el.id, h)}
                            style={{
                              position: 'absolute', width: 10, height: 10,
                              background: 'white', border: '2px solid #2c6ecb', borderRadius: 2,
                              cursor: `${h}-resize`, zIndex: 20,
                              ...(h.includes('n') ? { top: -5 } : { bottom: -5 }),
                              ...(h.includes('w') ? { left: -5 } : { right: -5 }),
                            }}
                          />
                        ))}
                        {/* Edge handles */}
                        {(['n', 's', 'e', 'w'] as const).map(h => (
                          <div key={h}
                            onMouseDown={(e) => handleResizeStart(e, el.id, h)}
                            style={{
                              position: 'absolute', zIndex: 20,
                              background: 'white', border: '2px solid #2c6ecb', borderRadius: 1,
                              cursor: h === 'n' || h === 's' ? 'ns-resize' : 'ew-resize',
                              ...(h === 'n' ? { top: -4, left: '50%', transform: 'translateX(-50%)', width: 16, height: 8 } :
                                 h === 's' ? { bottom: -4, left: '50%', transform: 'translateX(-50%)', width: 16, height: 8 } :
                                 h === 'w' ? { left: -4, top: '50%', transform: 'translateY(-50%)', width: 8, height: 16 } :
                                            { right: -4, top: '50%', transform: 'translateY(-50%)', width: 8, height: 16 }),
                            }}
                          />
                        ))}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Canvas background settings */}
            <div style={{ display: 'flex', gap: 12, marginTop: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <label style={{ fontSize: 12, color: '#6d7175' }}>Achtergrond:</label>
                <input type="color" value={template.backgroundColor.startsWith('#') ? template.backgroundColor : '#FFFFFF'} onChange={e => setTemplate(t => ({ ...t, backgroundColor: e.target.value }))}
                  style={{ width: 32, height: 28, border: '1px solid #c9cccf', borderRadius: 4, cursor: 'pointer' }} />
                <input type="text" value={template.backgroundColor} onChange={e => setTemplate(t => ({ ...t, backgroundColor: e.target.value }))}
                  placeholder="#FFFFFF"
                  style={{ width: 80, padding: '4px 6px', border: '1px solid #c9cccf', borderRadius: 4, fontSize: 11, fontFamily: 'monospace' }} />
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <label style={{ fontSize: 12, color: '#6d7175' }}>Padding:</label>
                <input type="range" min="-100" max="25" value={template.imagePadding} onChange={e => setTemplate(t => ({ ...t, imagePadding: parseInt(e.target.value) }))}
                  style={{ width: 80 }} />
                <span style={{ fontSize: 12, color: '#6d7175' }}>{template.imagePadding}%</span>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <label style={{ fontSize: 12, color: '#6d7175' }}>Fit:</label>
                <select value={template.imagefit} onChange={e => setTemplate(t => ({ ...t, imagefit: e.target.value as any }))}
                  style={{ padding: '4px 8px', fontSize: 12, border: '1px solid #c9cccf', borderRadius: 4 }}>
                  <option value="contain">Contain</option>
                  <option value="cover">Cover</option>
                  <option value="fill">Fill</option>
                </select>
              </div>
            </div>
          </div>

          {/* Right sidebar — Element properties */}
          <div>
            {selectedEl ? (
              <Card>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid #e1e3e5' }}>
                  <h3 style={{ fontSize: 13, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>
                    {selectedEl.type === 'price' ? '💰 Prijs element' :
                     selectedEl.type === 'sale_badge' ? '🏷️ Korting badge' :
                     selectedEl.type === 'text' ? '✏️ Tekst element' :
                     selectedEl.type === 'image' ? '🖼️ Afbeelding' : '⬜ Vorm'}
                  </h3>
                </div>
                <div style={{ padding: 12 }}>
                  {/* Image upload/preview */}
                  {selectedEl.type === 'image' && (
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 4 }}>
                        Afbeelding
                      </label>
                      {selectedEl.imageUrl && (
                        <div style={{
                          width: '100%', aspectRatio: '1', background: '#f6f6f7', borderRadius: 6,
                          overflow: 'hidden', border: '1px solid #e1e3e5', marginBottom: 8,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          <img src={selectedEl.imageUrl} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                        </div>
                      )}
                      <button
                        onClick={() => {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = 'image/png,image/jpeg,image/svg+xml,image/webp';
                          input.onchange = async (ev) => {
                            const file = (ev.target as HTMLInputElement).files?.[0];
                            if (!file) return;
                            setUploading(true);
                            try {
                              const fd = new FormData();
                              fd.append('file', file);
                              const res = await fetch(`/api/admin/feed-upload?secret=${encodeURIComponent(secret)}`, { method: 'POST', body: fd });
                              const data = await res.json();
                              if (data.success && data.url) {
                                updateElement(selectedEl.id, { imageUrl: data.url });
                                setSaveMsg('Afbeelding vervangen!');
                                setTimeout(() => setSaveMsg(''), 2000);
                              }
                            } catch { setSaveMsg('Upload mislukt'); }
                            finally { setUploading(false); }
                          };
                          input.click();
                        }}
                        disabled={uploading}
                        style={{
                          width: '100%', padding: '6px 10px', fontSize: 12, background: '#f6f6f7',
                          border: '1px solid #e1e3e5', borderRadius: 6, cursor: 'pointer',
                          color: '#1a1a1a', fontWeight: 500,
                        }}
                      >
                        {uploading ? '⏳ Uploaden...' : '📁 Andere afbeelding kiezen'}
                      </button>
                    </div>
                  )}

                  {/* Content */}
                  {selectedEl.type !== 'shape' && selectedEl.type !== 'image' && (
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 4 }}>
                        Inhoud
                      </label>
                      <input type="text" value={selectedEl.content || ''} onChange={e => updateElement(selectedEl.id, { content: e.target.value })}
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid #c9cccf', borderRadius: 6, fontSize: 12, boxSizing: 'border-box' }} />
                      <p style={{ fontSize: 10, color: '#8c9196', margin: '4px 0 0' }}>
                        Variabelen: {'{{price}}'} {'{{sale_price}}'} {'{{discount}}'}
                      </p>
                    </div>
                  )}

                  {/* Position */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>X (%)</label>
                      <input type="number" min="-100" max="200" step="1" value={Math.round(selectedEl.x)}
                        onChange={e => updateElement(selectedEl.id, { x: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid #c9cccf', borderRadius: 6, fontSize: 12, boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Y (%)</label>
                      <input type="number" min="-100" max="200" step="1" value={Math.round(selectedEl.y)}
                        onChange={e => updateElement(selectedEl.id, { y: parseFloat(e.target.value) || 0 })}
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid #c9cccf', borderRadius: 6, fontSize: 12, boxSizing: 'border-box' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Breedte (%)</label>
                      <input type="number" min="5" max="100" step="1" value={Math.round(selectedEl.width)}
                        onChange={e => updateElement(selectedEl.id, { width: parseFloat(e.target.value) || 10 })}
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid #c9cccf', borderRadius: 6, fontSize: 12, boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Hoogte (%)</label>
                      <input type="number" min="3" max="100" step="1" value={Math.round(selectedEl.height)}
                        onChange={e => updateElement(selectedEl.id, { height: parseFloat(e.target.value) || 10 })}
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid #c9cccf', borderRadius: 6, fontSize: 12, boxSizing: 'border-box' }} />
                    </div>
                  </div>

                  {/* Colors */}
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ marginBottom: 8 }}>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Achtergrond</label>
                      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                        <input type="color" value={selectedEl.backgroundColor.startsWith('#') ? selectedEl.backgroundColor : '#1a1a1a'}
                          onChange={e => updateElement(selectedEl.id, { backgroundColor: e.target.value })}
                          style={{ width: 32, height: 28, border: '1px solid #c9cccf', borderRadius: 4, cursor: 'pointer', flexShrink: 0 }} />
                        <input type="text" value={selectedEl.backgroundColor}
                          onChange={e => updateElement(selectedEl.id, { backgroundColor: e.target.value })}
                          placeholder="#F48832"
                          style={{ flex: 1, padding: '4px 6px', border: '1px solid #c9cccf', borderRadius: 4, fontSize: 11, boxSizing: 'border-box', fontFamily: 'monospace' }} />
                        <button onClick={() => updateElement(selectedEl.id, { backgroundColor: 'transparent' })}
                          style={{ padding: '4px 6px', fontSize: 9, border: '1px solid #c9cccf', borderRadius: 4, cursor: 'pointer', background: 'white', flexShrink: 0 }}>
                          Geen
                        </button>
                      </div>
                    </div>
                    {selectedEl.type !== 'shape' && selectedEl.type !== 'image' && (
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Tekstkleur</label>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          <input type="color" value={selectedEl.textColor.startsWith('#') ? selectedEl.textColor : '#FFFFFF'}
                            onChange={e => updateElement(selectedEl.id, { textColor: e.target.value })}
                            style={{ width: 32, height: 28, border: '1px solid #c9cccf', borderRadius: 4, cursor: 'pointer', flexShrink: 0 }} />
                          <input type="text" value={selectedEl.textColor}
                            onChange={e => updateElement(selectedEl.id, { textColor: e.target.value })}
                            placeholder="#FFFFFF"
                            style={{ flex: 1, padding: '4px 6px', border: '1px solid #c9cccf', borderRadius: 4, fontSize: 11, boxSizing: 'border-box', fontFamily: 'monospace' }} />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Font family, size & weight */}
                  {selectedEl.type !== 'shape' && selectedEl.type !== 'image' && (
                    <>
                      <div style={{ marginBottom: 8 }}>
                        <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Lettertype</label>
                        <select value={selectedEl.fontFamily || 'Montserrat'} onChange={e => updateElement(selectedEl.id, { fontFamily: e.target.value })}
                          style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #c9cccf', borderRadius: 6 }}>
                          <option value="Montserrat" style={{ fontFamily: 'Montserrat, sans-serif' }}>Montserrat</option>
                          <option value="Playfair Display" style={{ fontFamily: 'Playfair Display, serif' }}>Playfair Display</option>
                          <option value="Arial" style={{ fontFamily: 'Arial, sans-serif' }}>Arial</option>
                          <option value="Helvetica" style={{ fontFamily: 'Helvetica, sans-serif' }}>Helvetica</option>
                          <option value="Georgia" style={{ fontFamily: 'Georgia, serif' }}>Georgia</option>
                          <option value="Times New Roman" style={{ fontFamily: 'Times New Roman, serif' }}>Times New Roman</option>
                          <option value="Impact" style={{ fontFamily: 'Impact, sans-serif' }}>Impact</option>
                          <option value="Verdana" style={{ fontFamily: 'Verdana, sans-serif' }}>Verdana</option>
                        </select>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                        <div>
                          <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Lettergrootte</label>
                          <input type="range" min="1" max="12" step="0.5" value={selectedEl.fontSize}
                            onChange={e => updateElement(selectedEl.id, { fontSize: parseFloat(e.target.value) })}
                            style={{ width: '100%' }} />
                          <span style={{ fontSize: 10, color: '#6d7175' }}>{selectedEl.fontSize}</span>
                        </div>
                        <div>
                          <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Gewicht</label>
                          <select value={selectedEl.fontWeight} onChange={e => updateElement(selectedEl.id, { fontWeight: e.target.value })}
                            style={{ width: '100%', padding: '4px 6px', fontSize: 12, border: '1px solid #c9cccf', borderRadius: 4 }}>
                            <option value="400">Normal</option>
                            <option value="500">Medium</option>
                            <option value="600">Semi Bold</option>
                            <option value="700">Bold</option>
                            <option value="800">Extra Bold</option>
                            <option value="900">Black</option>
                          </select>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Border radius & opacity */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Hoekradius</label>
                      <input type="range" min="0" max="50" step="1" value={selectedEl.borderRadius}
                        onChange={e => updateElement(selectedEl.id, { borderRadius: parseInt(e.target.value) })}
                        style={{ width: '100%' }} />
                      <span style={{ fontSize: 10, color: '#6d7175' }}>{selectedEl.borderRadius}px</span>
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Dekking</label>
                      <input type="range" min="0.1" max="1" step="0.05" value={selectedEl.opacity}
                        onChange={e => updateElement(selectedEl.id, { opacity: parseFloat(e.target.value) })}
                        style={{ width: '100%' }} />
                      <span style={{ fontSize: 10, color: '#6d7175' }}>{Math.round(selectedEl.opacity * 100)}%</span>
                    </div>
                  </div>

                  {/* Rotation */}
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 2 }}>Rotatie</label>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input type="range" min="0" max="360" step="5" value={selectedEl.rotation || 0}
                        onChange={e => updateElement(selectedEl.id, { rotation: parseInt(e.target.value) })}
                        style={{ flex: 1 }} />
                      <input type="number" min="0" max="360" value={selectedEl.rotation || 0}
                        onChange={e => updateElement(selectedEl.id, { rotation: parseInt(e.target.value) || 0 })}
                        style={{ width: 50, padding: '4px 6px', border: '1px solid #c9cccf', borderRadius: 4, fontSize: 12, textAlign: 'center' }} />
                      <span style={{ fontSize: 10, color: '#6d7175' }}>°</span>
                    </div>
                    {(selectedEl.rotation || 0) !== 0 && (
                      <button onClick={() => updateElement(selectedEl.id, { rotation: 0 })}
                        style={{ marginTop: 4, padding: '2px 8px', fontSize: 10, background: '#f6f6f7', border: '1px solid #e1e3e5', borderRadius: 4, cursor: 'pointer' }}>
                        Reset rotatie
                      </button>
                    )}
                  </div>

                  {/* Shadow */}
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                      <input type="checkbox" checked={selectedEl.shadow || false}
                        onChange={e => updateElement(selectedEl.id, { shadow: e.target.checked })} />
                      Schaduw
                    </label>
                  </div>

                  {/* Duplicate */}
                  <button onClick={() => duplicateElement(selectedEl.id)} style={{
                    width: '100%', padding: '8px 10px', fontSize: 12, fontWeight: 500,
                    background: '#f6f6f7', border: '1px solid #e1e3e5', borderRadius: 6,
                    cursor: 'pointer', color: '#1a1a1a', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}>
                    📋 Dupliceren
                  </button>
                </div>
              </Card>
            ) : (
              <Card>
                <div style={{ padding: 24, textAlign: 'center', color: '#6d7175', fontSize: 13 }}>
                  Klik op een element om het te bewerken, of voeg een nieuw element toe.
                </div>
              </Card>
            )}

            {/* Feed URLs */}
            <Card style={{ marginTop: 12 }}>
              <div style={{ padding: 12 }}>
                <h4 style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Feed URLs</h4>
                <div style={{ marginBottom: 8 }}>
                  <div style={{ fontSize: 11, color: '#6d7175', marginBottom: 2 }}>📘 Facebook</div>
                  <code style={{ fontSize: 10, color: '#2c6ecb', wordBreak: 'break-all' }}>{SITE.url.replace('https://', '')}/api/facebook-feed</code>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: '#6d7175', marginBottom: 2 }}>🔍 Google</div>
                  <code style={{ fontSize: 10, color: '#2c6ecb', wordBreak: 'break-all' }}>{SITE.url.replace('https://', '')}/api/google-feed</code>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ==================== PRODUCTS TAB ==================== */}
      {activeTab === 'products' && (
        <div>
          <Card style={{ marginBottom: 16 }}>
            <div style={{ padding: 16 }}>
              <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Zoek producten..." style={{
                    flex: 1, padding: '10px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box',
                  }} />
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: '#6d7175' }}>
                  <span>{overrideCount} aangepast</span>
                  <span>·</span>
                  <span>{excludedCount} uitgesloten</span>
                </div>
              </div>
              {/* Global discount */}
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', background: '#fefce8', borderRadius: 8, border: '1px solid #fde68a' }}>
                <span style={{ fontSize: 14 }}>💰</span>
                <span style={{ fontSize: 13, color: '#92400e', fontWeight: 500 }}>Globale korting:</span>
                <input type="number" min="0" max="90" value={settings.globalDiscountPercent}
                  onChange={e => setSettings(s => ({ ...s, globalDiscountPercent: parseInt(e.target.value) || 0 }))}
                  style={{ width: 60, padding: '4px 8px', border: '1px solid #c9cccf', borderRadius: 4, fontSize: 13, textAlign: 'center' }} />
                <span style={{ fontSize: 13, color: '#92400e' }}>%</span>
                <button onClick={saveSettings} disabled={saving} style={{
                  marginLeft: 'auto', padding: '4px 12px', fontSize: 12, background: '#1a1a1a', color: 'white',
                  border: 'none', borderRadius: 6, cursor: 'pointer',
                }}>Opslaan</button>
              </div>
            </div>
          </Card>

          {loading ? (
            <Card><div style={{ padding: 40, textAlign: 'center', color: '#6d7175' }}>Laden...</div></Card>
          ) : (
            <Card>
              <div style={{
                display: 'grid', gridTemplateColumns: '60px 1fr 120px 120px 100px 80px',
                padding: '10px 20px', borderBottom: '1px solid #e1e3e5', fontSize: 12,
                fontWeight: 600, color: '#6d7175', textTransform: 'uppercase', letterSpacing: '0.5px',
              }}>
                <div>Foto</div><div>Product</div><div>Prijs</div><div>Actieprijs</div><div>Status</div><div></div>
              </div>

              {filteredProducts.map(product => {
                const override = getOverride(product.id);
                const { price, salePrice } = getDisplayPrices(product);
                const isEditing = editingProduct === product.id;
                const isExcluded = override?.excludeFromFeed;
                const hasOverride = !!override;
                const mappedImg = getProductThumb(product);
                const squarePreview = mappedImg
                  ? `/api/feed-image?url=${encodeURIComponent(mappedImg.startsWith('http') ? mappedImg : `${SITE.url}${mappedImg.startsWith('/') ? '' : '/'}${mappedImg}`)}&size=120&bg=FFFFFF`
                  : '';

                return (
                  <div key={product.id}>
                    <div style={{
                      display: 'grid', gridTemplateColumns: '60px 1fr 120px 120px 100px 80px',
                      padding: '12px 20px', borderBottom: '1px solid #f6f6f7', alignItems: 'center',
                      opacity: isExcluded ? 0.5 : 1, background: hasOverride ? '#fefce8' : 'transparent',
                    }}>
                      <div style={{ width: 44, height: 44, borderRadius: 6, overflow: 'hidden', background: '#f6f6f7', border: '1px solid #e1e3e5' }}>
                        {squarePreview ? <img src={squarePreview} alt="" style={{ width: 44, height: 44, objectFit: 'cover' }} /> :
                          <div style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📦</div>}
                      </div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{product.name}</div>
                        <div style={{ fontSize: 12, color: '#6d7175' }}>{product.handle}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a' }}>€{price.toFixed(2)}</div>
                        {override?.customPrice != null && <div style={{ fontSize: 11, color: '#916a00' }}>aangepast</div>}
                      </div>
                      <div>
                        {salePrice ? (
                          <><div style={{ fontSize: 14, fontWeight: 600, color: '#d82c0d' }}>€{salePrice.toFixed(2)}</div>
                          <div style={{ fontSize: 11, color: '#6d7175' }}>-{Math.round(((price - salePrice) / price) * 100)}%</div></>
                        ) : <div style={{ fontSize: 13, color: '#c9cccf' }}>—</div>}
                      </div>
                      <div>
                        {isExcluded ? <span style={{ fontSize: 12, color: '#d82c0d', background: '#fef2f2', padding: '2px 8px', borderRadius: 10 }}>Uitgesloten</span> :
                         hasOverride ? <span style={{ fontSize: 12, color: '#916a00', background: '#fefce8', padding: '2px 8px', borderRadius: 10 }}>Aangepast</span> :
                         <span style={{ fontSize: 12, color: '#166534', background: '#f0fdf4', padding: '2px 8px', borderRadius: 10 }}>Actief</span>}
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => isEditing ? setEditingProduct(null) : startEdit(product.id)} style={{
                          padding: '4px 10px', fontSize: 12, background: isEditing ? '#1a1a1a' : '#f6f6f7',
                          color: isEditing ? 'white' : '#1a1a1a', border: '1px solid #e1e3e5', borderRadius: 6, cursor: 'pointer',
                        }}>{isEditing ? '✕' : '✏️'}</button>
                        {hasOverride && <button onClick={() => deleteOverride(product.id)} style={{
                          padding: '4px 8px', fontSize: 12, background: '#fef2f2', color: '#d82c0d',
                          border: '1px solid #fecaca', borderRadius: 6, cursor: 'pointer',
                        }}>🗑</button>}
                      </div>
                    </div>

                    {isEditing && (
                      <div style={{ padding: '16px 20px', background: '#fafafa', borderBottom: '1px solid #e1e3e5' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 12, alignItems: 'end' }}>
                          <div>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 4 }}>Aangepaste prijs (€)</label>
                            <input type="number" step="0.01" value={editPrice} onChange={e => setEditPrice(e.target.value)} placeholder={product.price.toFixed(2)}
                              style={{ width: '100%', padding: '8px 10px', border: '1px solid #c9cccf', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }} />
                          </div>
                          <div>
                            <label style={{ fontSize: 12, fontWeight: 600, color: '#6d7175', display: 'block', marginBottom: 4 }}>Actieprijs (€)</label>
                            <input type="number" step="0.01" value={editSalePrice} onChange={e => setEditSalePrice(e.target.value)} placeholder="Leeg = auto"
                              style={{ width: '100%', padding: '8px 10px', border: '1px solid #c9cccf', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }} />
                          </div>
                          <div>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                              <input type="checkbox" checked={editExclude} onChange={e => setEditExclude(e.target.checked)} style={{ width: 16, height: 16 }} />
                              Uitsluiten
                            </label>
                          </div>
                          <button onClick={() => saveOverride(product.id)} disabled={saving} style={{
                            padding: '8px 20px', fontSize: 13, fontWeight: 600, background: '#1a1a1a', color: 'white',
                            border: 'none', borderRadius: 8, cursor: 'pointer', opacity: saving ? 0.7 : 1,
                          }}>{saving ? '...' : 'Opslaan'}</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <div style={{ padding: '12px 20px', fontSize: 13, color: '#8c9196' }}>
                {filteredProducts.length} product{filteredProducts.length !== 1 ? 'en' : ''}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ==================== SETTINGS TAB ==================== */}
      {activeTab === 'settings' && (
        <div>
          <Card style={{ marginBottom: 16 }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e1e3e5' }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Prijsinstellingen</h3>
            </div>
            <div style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>Globale korting (%)</label>
                  <input type="number" min="0" max="90" value={settings.globalDiscountPercent}
                    onChange={e => setSettings(s => ({ ...s, globalDiscountPercent: parseInt(e.target.value) || 0 }))}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }} />
                  <p style={{ fontSize: 12, color: '#6d7175', margin: '4px 0 0' }}>Automatische actieprijs op alle producten.</p>
                </div>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer', marginTop: 24 }}>
                    <input type="checkbox" checked={settings.useCompareAtPrice}
                      onChange={e => setSettings(s => ({ ...s, useCompareAtPrice: e.target.checked }))} style={{ width: 18, height: 18 }} />
                    Vergelijkingsprijs als &quot;van&quot; prijs
                  </label>
                  <p style={{ fontSize: 12, color: '#6d7175', margin: '4px 0 0 26px' }}>compareAtPrice → prijs, huidige prijs → actieprijs.</p>
                </div>
              </div>
            </div>
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e1e3e5' }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Feed metadata</h3>
            </div>
            <div style={{ padding: 20 }}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>Feed titel</label>
                <input type="text" value={settings.feedTitle} onChange={e => setSettings(s => ({ ...s, feedTitle: e.target.value }))}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>Feed beschrijving</label>
                <textarea value={settings.feedDescription} onChange={e => setSettings(s => ({ ...s, feedDescription: e.target.value }))} rows={3}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, boxSizing: 'border-box', resize: 'vertical' }} />
              </div>
            </div>
          </Card>

          <button onClick={saveSettings} disabled={saving} style={{
            padding: '10px 24px', fontSize: 14, fontWeight: 600, background: '#1a1a1a', color: 'white',
            border: 'none', borderRadius: 8, cursor: 'pointer', opacity: saving ? 0.7 : 1,
          }}>{saving ? 'Opslaan...' : 'Instellingen opslaan'}</button>
        </div>
      )}

      {/* ==================== PREVIEW TAB ==================== */}
      {activeTab === 'preview' && (() => {
        // Build flat list of all variants across all products (like the real feed)
        const feedItems: { product: StoredProduct; variant: any; title: string; price: number; salePrice: number | null; disc: number; imageUrl: string }[] = [];

        products.filter(p => !getOverride(p.id)?.excludeFromFeed).forEach(product => {
          const override = getOverride(product.id);

          // Size price adjustment logic (same as feed)
          const sizeOptionDef = product.options?.find((o: any) => {
            const n = o.name.toLowerCase();
            return n.includes('grootte') || n.includes('size') || n.includes('maat');
          });
          const sizeValues = sizeOptionDef?.values || [];

          if (product.variants && product.variants.length > 0) {
            const smallestSizeBasePrice = product.variants.find((v: any) => {
              if (!sizeOptionDef || sizeValues.length === 0) return true;
              return v.selectedOptions?.some((so: any) => so.name === sizeOptionDef.name && so.value === sizeValues[0]);
            })?.price || product.price;

            product.variants.forEach((variant: any) => {
              let adjustedPrice = smallestSizeBasePrice;
              if (sizeOptionDef && sizeValues.length > 0) {
                const variantSize = variant.selectedOptions?.find((so: any) => so.name === sizeOptionDef.name)?.value;
                const sizeIndex = variantSize ? sizeValues.indexOf(variantSize) : 0;
                adjustedPrice = smallestSizeBasePrice + (Math.max(0, sizeIndex) * 30);
              }

              let price = override?.customPrice ?? adjustedPrice;
              let salePrice: number | null = override?.customSalePrice ?? null;
              if (!salePrice && !override?.customSalePrice) {
                if (settings.useCompareAtPrice && variant.compareAtPrice && variant.compareAtPrice > price) {
                  salePrice = price; price = variant.compareAtPrice;
                } else if (settings.globalDiscountPercent > 0) {
                  salePrice = Math.round(price * (1 - settings.globalDiscountPercent / 100) * 100) / 100;
                }
              }

              const disc = salePrice ? Math.round(((price - salePrice) / price) * 100) : 0;
              const variantTitle = variant.title !== 'Default Title' ? ` - ${variant.title}` : '';
              const mappedImg = getVariantImage(variant, product);
              const imgUrl = mappedImg.startsWith('http') ? mappedImg : `${SITE.url}${mappedImg.startsWith('/') ? '' : '/'}${mappedImg}`;

              feedItems.push({
                product, variant,
                title: `${product.name}${variantTitle}`,
                price, salePrice, disc, imageUrl: imgUrl,
              });
            });
          } else {
            const { price, salePrice } = getDisplayPrices(product);
            const disc = salePrice ? Math.round(((price - salePrice) / price) * 100) : 0;
            feedItems.push({
              product, variant: null,
              title: product.name,
              price, salePrice, disc,
              imageUrl: getProductImageUrl(product),
            });
          }
        });

        return (
        <div>
          <Card>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e1e3e5' }}>
              <h3 style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>
                Feed Preview — Alle variaties zoals Facebook ze ziet
              </h3>
              <p style={{ fontSize: 12, color: '#6d7175', margin: '4px 0 0' }}>
                {feedItems.length} items in de feed (producten × varianten).
              </p>
              <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f0f4ff', padding: '8px 14px', borderRadius: 8, border: '1px solid #c5d5f0' }}>
                  <span style={{ fontSize: 14 }}>📘</span>
                  <div>
                    <div style={{ fontSize: 11, color: '#6d7175', marginBottom: 2 }}>Facebook Feed URL</div>
                    <code style={{ fontSize: 12, color: '#1a56db', wordBreak: 'break-all' }}>{SITE.url}/api/facebook-feed</code>
                  </div>
                  <button onClick={() => navigator.clipboard.writeText(`${SITE.url}/api/facebook-feed`)}
                    style={{ padding: '4px 10px', fontSize: 11, background: '#1877F2', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', flexShrink: 0 }}>
                    Kopieer
                  </button>
                  <a href="/api/facebook-feed" target="_blank" style={{ fontSize: 11, color: '#1a56db', textDecoration: 'none', flexShrink: 0 }}>↗</a>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f0f9f0', padding: '8px 14px', borderRadius: 8, border: '1px solid #c5e0c5' }}>
                  <span style={{ fontSize: 14 }}>🔍</span>
                  <div>
                    <div style={{ fontSize: 11, color: '#6d7175', marginBottom: 2 }}>Google Feed URL</div>
                    <code style={{ fontSize: 12, color: '#166534', wordBreak: 'break-all' }}>{SITE.url}/api/google-feed</code>
                  </div>
                  <button onClick={() => navigator.clipboard.writeText(`${SITE.url}/api/google-feed`)}
                    style={{ padding: '4px 10px', fontSize: 11, background: '#34a853', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', flexShrink: 0 }}>
                    Kopieer
                  </button>
                  <a href="/api/google-feed" target="_blank" style={{ fontSize: 11, color: '#166534', textDecoration: 'none', flexShrink: 0 }}>↗</a>
                </div>
              </div>
            </div>
            <div style={{ padding: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                {feedItems.map((item, idx) => {
                  const colorOpt = item.variant?.selectedOptions?.find((so: any) =>
                    so.name.toLowerCase().includes('kleur') || so.name.toLowerCase().includes('color'));
                  const sizeOpt = item.variant?.selectedOptions?.find((so: any) =>
                    so.name.toLowerCase().includes('grootte') || so.name.toLowerCase().includes('size') || so.name.toLowerCase().includes('maat'));

                  return (
                    <div key={`${item.product.id}-${item.variant?.id || 'no-var'}-${idx}`} style={{
                      border: '1px solid #e1e3e5', borderRadius: 12, overflow: 'hidden', background: 'white',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                    }}>
                      {/* Image with template overlay */}
                      <div style={{
                        position: 'relative', aspectRatio: '1', backgroundColor: template.backgroundColor,
                        overflow: 'hidden',
                      }}>
                        <div style={{
                          position: 'absolute', inset: `${template.imagePadding}%`,
                          overflow: 'hidden',
                        }}>
                          <img src={item.imageUrl} alt={item.title}
                            style={{ width: '100%', height: '100%', objectFit: template.imagefit === 'fill' ? 'cover' : template.imagefit }} />
                        </div>

                        {/* Overlay elements */}
                        {template.elements.filter(el => el.visible).map(el => {
                          if (el.type === 'sale_badge' && item.disc === 0) return null;
                          const text = (el.content || '')
                            .replace('{{price}}', item.price.toFixed(0))
                            .replace('{{sale_price}}', (item.salePrice || item.price).toFixed(0))
                            .replace('{{discount}}', item.disc.toString());
                          const isOldPrice = el.content?.includes('{{price}}') && el.type === 'text' && item.salePrice;

                          return (
                            <div key={el.id} style={{
                              position: 'absolute', left: `${el.x}%`, top: `${el.y}%`,
                              width: `${el.width}%`, height: `${el.height}%`,
                              backgroundColor: el.backgroundColor === 'transparent' ? 'transparent' : el.backgroundColor,
                              borderRadius: `${el.borderRadius}px`, opacity: el.opacity,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              boxShadow: el.shadow ? `0 2px ${el.shadowBlur || 8}px ${el.shadowColor || 'rgba(0,0,0,0.2)'}` : 'none',
                              transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                            }}>
                              {el.type === 'image' && el.imageUrl ? (
                                <img src={el.imageUrl} alt="" style={{
                                  width: '100%', height: '100%', objectFit: 'contain',
                                  borderRadius: `${el.borderRadius}px`,
                                }} />
                              ) : el.type !== 'shape' && (
                                <span style={{
                                  color: el.textColor, fontSize: `${el.fontSize * 2.4}px`,
                                  fontWeight: el.fontWeight as any, fontFamily: `${el.fontFamily || 'Montserrat'}, sans-serif`,
                                  textDecoration: isOldPrice ? 'line-through' : 'none', whiteSpace: 'nowrap',
                                }}>{text}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Product info */}
                      <div style={{ padding: 10 }}>
                        <div style={{ fontSize: 12, fontWeight: 500, color: '#1a1a1a', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.title}
                        </div>
                        {/* Variant options */}
                        {(colorOpt || sizeOpt) && (
                          <div style={{ display: 'flex', gap: 4, marginBottom: 4, flexWrap: 'wrap' }}>
                            {colorOpt && (
                              <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 8, background: '#f0f0f0', color: '#6d7175' }}>
                                {colorOpt.value}
                              </span>
                            )}
                            {sizeOpt && (
                              <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 8, background: '#f0f0f0', color: '#6d7175' }}>
                                {sizeOpt.value}
                              </span>
                            )}
                          </div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {item.salePrice ? (
                              <>
                                <span style={{ fontSize: 14, fontWeight: 700, color: '#d82c0d' }}>€{item.salePrice.toFixed(2)}</span>
                                <span style={{ fontSize: 11, color: '#6d7175', textDecoration: 'line-through' }}>€{item.price.toFixed(2)}</span>
                                <span style={{ fontSize: 10, color: '#d82c0d', fontWeight: 600 }}>-{item.disc}%</span>
                              </>
                            ) : (
                              <span style={{ fontSize: 14, fontWeight: 700, color: '#1a1a1a' }}>€{item.price.toFixed(2)}</span>
                            )}
                          </div>
                          {(() => {
                            const vId = item.variant?.id?.split('/').pop() || item.variant?.id || item.product.id;
                            const vKey = item.variant?.sku || vId;
                            return (
                              <a
                                href={`/api/rendered-image/${vKey}.jpg`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  fontSize: 10, padding: '2px 8px', borderRadius: 6,
                                  background: '#1877F2', color: 'white', textDecoration: 'none',
                                  fontWeight: 600, whiteSpace: 'nowrap',
                                }}
                              >
                                🖼️ Render
                              </a>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
        );
      })()}
    </div>
  );
}


// ============================================================
// INVENTORY PAGE
// ============================================================
function InventoryPage({ items, stats, loading, onRefresh, secret, products }: {
  items: any[];
  stats: any;
  loading: boolean;
  onRefresh: () => void;
  secret: string;
  products: StoredProduct[];
}) {
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [filterCategory, setFilterCategory] = useState<'all' | 'frame' | 'desktop'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [adjustingId, setAdjustingId] = useState<string | null>(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [showMovements, setShowMovements] = useState<string | null>(null);
  const [movements, setMovements] = useState<any[]>([]);

  // History view state
  const [showHistory, setShowHistory] = useState(false);
  const [allMovements, setAllMovements] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Cost distribution state
  const [showCostDistribute, setShowCostDistribute] = useState(false);
  const [costAmount, setCostAmount] = useState('4000');
  const [costLabel, setCostLabel] = useState('Verzend- & importkosten');
  const [costMethod, setCostMethod] = useState<'proportional' | 'per_unit'>('proportional');
  const [costDistributing, setCostDistributing] = useState(false);
  const [costResult, setCostResult] = useState<any>(null);

  // Form fields
  const [formCategory, setFormCategory] = useState<'frame' | 'desktop'>('frame');
  const [formSku, setFormSku] = useState('');
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formModel, setFormModel] = useState('');
  const [formColor, setFormColor] = useState('');
  const [formSize, setFormSize] = useState('');
  const [formQuantity, setFormQuantity] = useState('');
  const [formCostPrice, setFormCostPrice] = useState('');
  const [formSupplier, setFormSupplier] = useState('Shenghua');
  const [formSupplierRef, setFormSupplierRef] = useState('');
  const [formLinkedProducts, setFormLinkedProducts] = useState<string[]>([]);
  const [formMinStock, setFormMinStock] = useState('5');
  const [formNotes, setFormNotes] = useState('');

  const resetForm = () => {
    setFormCategory('frame');
    setFormSku('');
    setFormName('');
    setFormDescription('');
    setFormModel('');
    setFormColor('');
    setFormSize('');
    setFormQuantity('');
    setFormCostPrice('');
    setFormSupplier('Shenghua');
    setFormSupplierRef('');
    setFormLinkedProducts([]);
    setFormMinStock('5');
    setFormNotes('');
    setEditingId(null);
    setFormError('');
  };

  const openEditForm = (item: any) => {
    setFormCategory(item.category);
    setFormSku(item.sku);
    setFormName(item.name);
    setFormDescription(item.description || '');
    setFormModel(item.model || '');
    setFormColor(item.color);
    setFormSize(item.size || '');
    setFormQuantity(String(item.quantity));
    setFormCostPrice(String(item.costPrice));
    setFormSupplier(item.supplier);
    setFormSupplierRef(item.supplierRef || '');
    setFormLinkedProducts(item.linkedProductIds || []);
    setFormMinStock(String(item.minStockLevel));
    setFormNotes(item.notes || '');
    setEditingId(item.id);
    setShowForm(true);
    setFormError('');
  };

  const handleSubmit = async () => {
    if (!formName.trim()) { setFormError('Naam is verplicht'); return; }
    if (!formSku.trim()) { setFormError('SKU is verplicht'); return; }

    setFormLoading(true);
    setFormError('');

    try {
      const payload: any = {
        category: formCategory,
        sku: formSku.trim(),
        name: formName.trim(),
        description: formDescription.trim(),
        model: formModel.trim(),
        color: formColor.trim(),
        size: formSize.trim() || undefined,
        quantity: Number(formQuantity) || 0,
        costPrice: Number(formCostPrice) || 0,
        costCurrency: 'EUR',
        supplier: formSupplier.trim(),
        supplierRef: formSupplierRef.trim(),
        linkedProductIds: formLinkedProducts,
        minStockLevel: Number(formMinStock) || 5,
        notes: formNotes.trim(),
      };

      if (editingId) {
        payload.id = editingId;
        const res = await fetch('/api/admin/inventory', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!data.success) { setFormError(data.error || 'Fout bij bijwerken'); return; }
      } else {
        const res = await fetch('/api/admin/inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!data.success) { setFormError(data.error || 'Fout bij aanmaken'); return; }
      }

      resetForm();
      setShowForm(false);
      onRefresh();
    } catch (e: any) {
      setFormError(e.message || 'Onbekende fout');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/inventory?id=${id}&secret=${encodeURIComponent(secret)}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setDeleteConfirmId(null);
        onRefresh();
      }
    } catch (e) { console.error(e); }
  };

  const handleAdjustStock = async (id: string) => {
    if (!adjustQty || Number(adjustQty) === 0) return;
    try {
      const res = await fetch('/api/admin/inventory', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
        body: JSON.stringify({
          id,
          action: 'adjust',
          quantity: Number(adjustQty),
          type: 'adjustment',
          reason: adjustReason || 'Handmatige aanpassing',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAdjustingId(null);
        setAdjustQty('');
        setAdjustReason('');
        onRefresh();
      }
    } catch (e) { console.error(e); }
  };

  const loadMovements = async (itemId: string) => {
    try {
      const res = await fetch(`/api/admin/inventory?movements=${itemId}&secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success) {
        setMovements(data.movements);
        setShowMovements(itemId);
      }
    } catch (e) { console.error(e); }
  };

  // Import Shenghua PI data
  const handleImportPI = async () => {
    setImportLoading(true);
    try {
      const piItems = [
        // Frames - SHB320-D650 (DeskPro Frame - 3 Stage Rectangle)
        { category: 'frame', sku: 'SHB320-D650-BLK', name: 'DeskPro Frame', description: 'Load capacity: 120kg, Speed: 35mm/s, Height: 600-1250mm, Width: 1060-1800mm, Bluetooth', model: 'SHB320-D650', color: 'Zwart (RAL9005)', quantity: 70, costPrice: 112, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 10 },
        { category: 'frame', sku: 'SHB320-D650-WHT', name: 'DeskPro Frame', description: 'Load capacity: 120kg, Speed: 35mm/s, Height: 600-1250mm, Width: 1060-1800mm, Bluetooth', model: 'SHB320-D650', color: 'Wit (8222)', quantity: 30, costPrice: 112, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 5 },
        { category: 'frame', sku: 'SHB320-D650-SLV', name: 'DeskPro Frame', description: 'Load capacity: 120kg, Speed: 35mm/s, Height: 600-1250mm, Width: 1060-1800mm, Bluetooth', model: 'SHB320-D650', color: 'Zilver (2921)', quantity: 5, costPrice: 112, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 2 },
        // Frames - SHB210-Z500 (DeskOne Frame - 2 Stage Square)
        { category: 'frame', sku: 'SHB210-Z500-BLK', name: 'DeskOne Frame', description: 'Load capacity: 120kg, Speed: 25mm/s, Height: 700-1200mm, Width: 1060-1800mm', model: 'SHB210-Z500', color: 'Zwart (RAL9005)', quantity: 40, costPrice: 85, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 5 },
        { category: 'frame', sku: 'SHB210-Z500-WHT', name: 'DeskOne Frame', description: 'Load capacity: 120kg, Speed: 25mm/s, Height: 700-1200mm, Width: 1060-1800mm', model: 'SHB210-Z500', color: 'Wit (8222)', quantity: 10, costPrice: 85, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 3 },
        { category: 'frame', sku: 'SHB210-Z500-SLV', name: 'DeskOne Frame', description: 'Load capacity: 120kg, Speed: 25mm/s, Height: 700-1200mm, Width: 1060-1800mm', model: 'SHB210-Z500', color: 'Zilver (2921)', quantity: 5, costPrice: 85, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 2 },
        // Desktops for DeskPro - 1200x600
        { category: 'desktop', sku: 'MDF-PRO-1200-CW', name: 'DeskPro Blad 120x60', description: 'L1200×W600×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Cairo Walnut', size: '1200x600', quantity: 17, costPrice: 20, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 3 },
        { category: 'desktop', sku: 'MDF-PRO-1200-PW', name: 'DeskPro Blad 120x60', description: 'L1200×W600×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Pear Wood', size: '1200x600', quantity: 13, costPrice: 20, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 3 },
        { category: 'desktop', sku: 'MDF-PRO-1200-WHT', name: 'DeskPro Blad 120x60', description: 'L1200×W600×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Wit', size: '1200x600', quantity: 9, costPrice: 20, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 2 },
        { category: 'desktop', sku: 'MDF-PRO-1200-BLK', name: 'DeskPro Blad 120x60', description: 'L1200×W600×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Zwart', size: '1200x600', quantity: 5, costPrice: 20, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 1 },
        // Desktops for DeskPro - 1400x700
        { category: 'desktop', sku: 'MDF-PRO-1400-CW', name: 'DeskPro Blad 140x70', description: 'L1400×W700×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Cairo Walnut', size: '1400x700', quantity: 21, costPrice: 35, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 5 },
        { category: 'desktop', sku: 'MDF-PRO-1400-PW', name: 'DeskPro Blad 140x70', description: 'L1400×W700×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Pear Wood', size: '1400x700', quantity: 16, costPrice: 35, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 3 },
        { category: 'desktop', sku: 'MDF-PRO-1400-WHT', name: 'DeskPro Blad 140x70', description: 'L1400×W700×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Wit', size: '1400x700', quantity: 11, costPrice: 35, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 2 },
        { category: 'desktop', sku: 'MDF-PRO-1400-BLK', name: 'DeskPro Blad 140x70', description: 'L1400×W700×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Zwart', size: '1400x700', quantity: 6, costPrice: 35, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 1 },
        // Desktops for DeskPro - 1600x800
        { category: 'desktop', sku: 'MDF-PRO-1600-CW', name: 'DeskPro Blad 160x80', description: 'L1600×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Cairo Walnut', size: '1600x800', quantity: 14, costPrice: 38, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 3 },
        { category: 'desktop', sku: 'MDF-PRO-1600-PW', name: 'DeskPro Blad 160x80', description: 'L1600×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Pear Wood', size: '1600x800', quantity: 11, costPrice: 38, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 2 },
        { category: 'desktop', sku: 'MDF-PRO-1600-WHT', name: 'DeskPro Blad 160x80', description: 'L1600×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Wit', size: '1600x800', quantity: 7, costPrice: 38, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 2 },
        { category: 'desktop', sku: 'MDF-PRO-1600-BLK', name: 'DeskPro Blad 160x80', description: 'L1600×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Zwart', size: '1600x800', quantity: 4, costPrice: 38, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 1 },
        // Desktops for DeskPro - 1800x800
        { category: 'desktop', sku: 'MDF-PRO-1800-CW', name: 'DeskPro Blad 180x80', description: 'L1800×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Cairo Walnut', size: '1800x800', quantity: 4, costPrice: 50, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-PRO-1800-PW', name: 'DeskPro Blad 180x80', description: 'L1800×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Pear Wood', size: '1800x800', quantity: 3, costPrice: 50, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-PRO-1800-WHT', name: 'DeskPro Blad 180x80', description: 'L1800×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Wit', size: '1800x800', quantity: 2, costPrice: 50, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-PRO-1800-BLK', name: 'DeskPro Blad 180x80', description: 'L1800×W800×H25mm, pre-drill holes', model: 'MDF-DESKPRO', color: 'Zwart', size: '1800x800', quantity: 1, costPrice: 50, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15274724753732'], minStockLevel: 1 },
        // Desktops for DeskOne - 1200x600
        { category: 'desktop', sku: 'MDF-ONE-1200-CW', name: 'DeskOne Blad 120x60', description: 'L1200×W600×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Cairo Walnut', size: '1200x600', quantity: 3, costPrice: 20, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-ONE-1200-PW', name: 'DeskOne Blad 120x60', description: 'L1200×W600×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Pear Wood', size: '1200x600', quantity: 2, costPrice: 20, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-ONE-1200-WHT', name: 'DeskOne Blad 120x60', description: 'L1200×W600×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Wit', size: '1200x600', quantity: 1, costPrice: 20, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        // Desktops for DeskOne - 1400x700
        { category: 'desktop', sku: 'MDF-ONE-1400-CW', name: 'DeskOne Blad 140x70', description: 'L1400×W700×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Cairo Walnut', size: '1400x700', quantity: 3, costPrice: 35, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-ONE-1400-PW', name: 'DeskOne Blad 140x70', description: 'L1400×W700×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Pear Wood', size: '1400x700', quantity: 2, costPrice: 35, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-ONE-1400-WHT', name: 'DeskOne Blad 140x70', description: 'L1400×W700×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Wit', size: '1400x700', quantity: 1, costPrice: 35, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        // Desktops for DeskOne - 1600x800
        { category: 'desktop', sku: 'MDF-ONE-1600-CW', name: 'DeskOne Blad 160x80', description: 'L1600×W800×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Cairo Walnut', size: '1600x800', quantity: 2, costPrice: 38, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-ONE-1600-PW', name: 'DeskOne Blad 160x80', description: 'L1600×W800×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Pear Wood', size: '1600x800', quantity: 1, costPrice: 38, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
        { category: 'desktop', sku: 'MDF-ONE-1600-WHT', name: 'DeskOne Blad 160x80', description: 'L1600×W800×H25mm, pre-drill holes, zonder gat', model: 'MDF-DESKONE', color: 'Wit', size: '1600x800', quantity: 1, costPrice: 38, costCurrency: 'USD', supplier: 'Shenghua', supplierRef: 'PI SH20251027XDL001', linkedProductIds: ['shopify_15272235729220'], minStockLevel: 1 },
      ];

      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
        body: JSON.stringify({ items: piItems }),
      });
      const data = await res.json();
      if (data.success) {
        setShowImport(false);
        onRefresh();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setImportLoading(false);
    }
  };

  // Load all movement history
  const loadAllHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/admin/inventory?movements=all&secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success) {
        setAllMovements(data.movements);
        setShowHistory(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Distribute costs across all items
  const handleDistributeCosts = async () => {
    const amount = Number(costAmount);
    if (!amount || amount <= 0) return;
    setCostDistributing(true);
    setCostResult(null);

    try {
      const totalValue = items.reduce((sum: number, i: any) => sum + (i.quantity * i.costPrice), 0);
      const totalUnits = items.reduce((sum: number, i: any) => sum + i.quantity, 0);

      const updates: any[] = [];

      for (const item of items) {
        if (item.quantity === 0) continue;

        let extraPerUnit = 0;
        if (costMethod === 'proportional') {
          // Proportional to value: items with higher value get more cost allocated
          const itemShare = (item.quantity * item.costPrice) / totalValue;
          const itemCost = amount * itemShare;
          extraPerUnit = itemCost / item.quantity;
        } else {
          // Equal per unit
          extraPerUnit = amount / totalUnits;
        }

        const newCostPrice = Math.round((item.costPrice + extraPerUnit) * 100) / 100;

        const res = await fetch('/api/admin/inventory', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
          body: JSON.stringify({
            id: item.id,
            costPrice: newCostPrice,
          }),
        });
        const data = await res.json();
        if (data.success) {
          updates.push({
            sku: item.sku,
            color: item.color,
            name: item.name,
            oldPrice: item.costPrice,
            newPrice: newCostPrice,
            extra: Math.round(extraPerUnit * 100) / 100,
            qty: item.quantity,
          });
        }
      }

      setCostResult({
        amount,
        label: costLabel,
        method: costMethod,
        totalValue,
        totalUnits,
        updates,
        newTotalValue: items.reduce((sum: number, i: any) => {
          const u = updates.find((u: any) => u.sku === i.sku);
          return sum + (i.quantity * (u ? u.newPrice : i.costPrice));
        }, 0),
      });
      onRefresh();
    } catch (e) {
      console.error(e);
    } finally {
      setCostDistributing(false);
    }
  };

  if (loading) return <Spinner />;

  // Helper: determine product group
  const getProductGroup = (item: any): string => {
    if (item.name?.includes('DeskPro') || item.sku?.startsWith('SHB320') || item.sku?.startsWith('MDF-PRO')) return 'deskpro';
    if (item.name?.includes('DeskOne') || item.sku?.startsWith('SHB210') || item.sku?.startsWith('MDF-ONE')) return 'deskone';
    return 'other';
  };

  // Filter items
  const filteredItems = items.filter(item => {
    if (filterCategory !== 'all' && item.category !== filterCategory) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        item.name?.toLowerCase().includes(q) ||
        item.sku?.toLowerCase().includes(q) ||
        item.color?.toLowerCase().includes(q) ||
        item.model?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Helper: parse size string to numeric area for sorting (e.g. "1200x600" → 1200)
  const parseSizeWidth = (size?: string): number => {
    if (!size) return 0;
    const match = size.match(/^(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  };

  // Helper: color sort order (alphabetical but consistent grouping)
  const colorSortKey = (color?: string): string => {
    if (!color) return 'zzz';
    const c = color.toLowerCase();
    if (c.includes('walnut') || c.includes('cairo')) return 'a_cairo_walnut';
    if (c.includes('pear')) return 'b_pear_wood';
    if (c.includes('wit') || c.includes('white') || c.includes('8222')) return 'c_wit';
    if (c.includes('zwart') || c.includes('black') || c.includes('ral9005')) return 'd_zwart';
    if (c.includes('zilver') || c.includes('silver') || c.includes('2921')) return 'e_zilver';
    return `f_${c}`;
  };

  // Sort: group by product (DeskPro first, then DeskOne), frames before desktops
  // Frames: by quantity desc
  // Desktops: by color, then by size small→large
  const sortedItems = [...filteredItems].sort((a, b) => {
    const groupA = getProductGroup(a);
    const groupB = getProductGroup(b);
    // DeskPro first, then DeskOne, then other
    const groupOrder: Record<string, number> = { deskpro: 0, deskone: 1, other: 2 };
    if (groupOrder[groupA] !== groupOrder[groupB]) return groupOrder[groupA] - groupOrder[groupB];
    // Within group: frames first
    if (a.category !== b.category) return a.category === 'frame' ? -1 : 1;
    // Frames: sort by quantity desc
    if (a.category === 'frame') {
      return (b.quantity || 0) - (a.quantity || 0);
    }
    // Desktops: sort by color first, then by size (small → large)
    const colorA = colorSortKey(a.color);
    const colorB = colorSortKey(b.color);
    if (colorA !== colorB) return colorA.localeCompare(colorB);
    return parseSizeWidth(a.size) - parseSizeWidth(b.size);
  });

  // Build grouped sections for rendering
  type GroupSection = { title: string; subtitle: string; items: any[]; totalQty: number; totalValue: number };
  const groupMap: Record<string, GroupSection> = {};
  for (const item of sortedItems) {
    const g = getProductGroup(item);
    const key = `${g}_${item.category}`;
    if (!groupMap[key]) {
      const productLabel = g === 'deskpro' ? 'DeskPro' : g === 'deskone' ? 'DeskOne' : 'Overig';
      const typeLabel = item.category === 'frame' ? 'Frames' : 'Bureaubladen';
      groupMap[key] = {
        title: `${productLabel} — ${typeLabel}`,
        subtitle: item.category === 'frame'
          ? (g === 'deskpro' ? 'SHB320-D650 · 3-Stage · Bluetooth' : 'SHB210-Z500 · 2-Stage')
          : (g === 'deskpro' ? 'MDF bladen met 2 gaten' : 'MDF bladen zonder gat'),
        items: [],
        totalQty: 0,
        totalValue: 0,
      };
    }
    groupMap[key].items.push(item);
    groupMap[key].totalQty += item.quantity || 0;
    groupMap[key].totalValue += (item.quantity || 0) * (item.costPrice || 0);
  }
  const groups = Object.values(groupMap);

  const movementTypeLabel = (type: string) => {
    switch (type) {
      case 'purchase': return 'Inkoop';
      case 'sale': return 'Verkoop';
      case 'adjustment': return 'Aanpassing';
      case 'return': return 'Retour';
      case 'reserved': return 'Gereserveerd';
      case 'unreserved': return 'Vrijgegeven';
      default: return type;
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Voorraadbeheer</h2>
          <p style={{ fontSize: 14, color: '#6d7175', margin: '4px 0 0' }}>
            Beheer je voorraad van frames en bureaubladen
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={onRefresh}
            style={{
              padding: '8px 16px', background: '#f6f6f7', border: '1px solid #c9cccf',
              borderRadius: 8, fontSize: 13, fontWeight: 500, color: '#1a1a1a',
            }}
          >
            Ververs
          </button>
          {items.length > 0 && (
            <>
              <button
                onClick={() => { loadAllHistory(); setShowCostDistribute(false); }}
                disabled={historyLoading}
                style={{
                  padding: '8px 16px',
                  background: showHistory ? '#1a1a1a' : '#f6f6f7',
                  color: showHistory ? 'white' : '#1a1a1a',
                  border: showHistory ? 'none' : '1px solid #c9cccf',
                  borderRadius: 8, fontSize: 13, fontWeight: 600,
                  opacity: historyLoading ? 0.6 : 1,
                }}
              >
                {historyLoading ? '⏳' : '📋'} Geschiedenis
              </button>
              <button
                onClick={() => { setShowCostDistribute(!showCostDistribute); setCostResult(null); setShowHistory(false); }}
                style={{
                  padding: '8px 16px',
                  background: showCostDistribute ? '#916a00' : '#f6f6f7',
                  color: showCostDistribute ? 'white' : '#1a1a1a',
                  border: showCostDistribute ? 'none' : '1px solid #c9cccf',
                  borderRadius: 8, fontSize: 13, fontWeight: 600,
                }}
              >
                💰 Verdeel kosten
              </button>
            </>
          )}
          {items.length === 0 && (
            <button
              onClick={() => setShowImport(true)}
              style={{
                padding: '8px 16px', background: '#2c6ecb', color: 'white',
                border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
              }}
            >
              📦 Importeer PI Data
            </button>
          )}
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            style={{
              padding: '8px 16px', background: '#1a1a1a', color: 'white',
              border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
            }}
          >
            + Nieuw item
          </button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
          <StatCard value={stats.totalItems} label="Unieke items" icon={Icons.inventory} />
          <StatCard value={stats.totalUnits} label="Totaal stuks" icon={Icons.products} />
          <StatCard value={stats.frameCount} label="Frames" icon={Icons.products} />
          <StatCard value={stats.desktopCount} label="Bureaubladen" icon={Icons.collections} />
          <StatCard value={`€${stats.totalValue?.toLocaleString('nl-NL', { minimumFractionDigits: 0 })}`} label="Voorraadwaarde (EUR)" icon={Icons.store} />
          <StatCard value={stats.lowStockCount} label="Lage voorraad" icon={Icons.scrape} />
        </div>
      )}

      {/* ==================== HISTORY PANEL ==================== */}
      {showHistory && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{
            padding: '16px 20px', borderBottom: '1px solid #e1e3e5',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>
                📋 Voorraad Geschiedenis
              </h3>
              <p style={{ fontSize: 12, color: '#8c9196', margin: '2px 0 0' }}>
                Alle voorraadwijzigingen op één plek — {allMovements.length} mutatie{allMovements.length !== 1 ? 's' : ''}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                onClick={loadAllHistory}
                disabled={historyLoading}
                style={{
                  padding: '6px 14px', background: '#f6f6f7', border: '1px solid #c9cccf',
                  borderRadius: 6, fontSize: 12, fontWeight: 500, color: '#1a1a1a',
                  opacity: historyLoading ? 0.5 : 1,
                }}
              >
                Ververs
              </button>
              <button
                onClick={() => setShowHistory(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, color: '#8c9196', padding: '0 4px', lineHeight: 1 }}
              >
                ×
              </button>
            </div>
          </div>

          {allMovements.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: '#8c9196', fontSize: 14 }}>
              Nog geen voorraadwijzigingen geregistreerd.
              <br />
              <span style={{ fontSize: 12 }}>Gebruik de +/- knoppen of "± Stel in" om voorraad aan te passen.</span>
            </div>
          ) : (
            <div>
              {/* Header */}
              <div style={{
                display: 'grid', gridTemplateColumns: '140px 1fr 100px 60px 1fr 130px',
                padding: '8px 20px', borderBottom: '1px solid #e1e3e5',
                fontSize: 11, fontWeight: 600, color: '#8c9196', textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}>
                <span>Datum</span>
                <span>Product</span>
                <span>Kleur</span>
                <span style={{ textAlign: 'center' }}>Aantal</span>
                <span>Reden</span>
                <span>Type</span>
              </div>

              {/* Rows */}
              <div style={{ maxHeight: 500, overflowY: 'auto' }}>
                {allMovements.map((m: any, idx: number) => {
                  const isPositive = m.quantity > 0;
                  const dateStr = new Date(m.createdAt);
                  const isToday = new Date().toDateString() === dateStr.toDateString();
                  const yesterday = new Date();
                  yesterday.setDate(yesterday.getDate() - 1);
                  const isYesterday = yesterday.toDateString() === dateStr.toDateString();

                  // Show date separator
                  const prevDate = idx > 0 ? new Date(allMovements[idx - 1].createdAt).toDateString() : null;
                  const showDateHeader = idx === 0 || dateStr.toDateString() !== prevDate;

                  return (
                    <div key={m.id}>
                      {showDateHeader && (
                        <div style={{
                          padding: '8px 20px',
                          background: '#f6f6f7',
                          borderBottom: '1px solid #e1e3e5',
                          fontSize: 12, fontWeight: 700, color: '#6d7175',
                        }}>
                          {isToday ? '📅 Vandaag' : isYesterday ? '📅 Gisteren' : `📅 ${dateStr.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`}
                        </div>
                      )}
                      <div style={{
                        display: 'grid', gridTemplateColumns: '140px 1fr 100px 60px 1fr 130px',
                        padding: '8px 20px',
                        borderBottom: '1px solid #f6f6f7',
                        alignItems: 'center',
                        fontSize: 13,
                      }}>
                        {/* Date/time */}
                        <div style={{ color: '#8c9196', fontSize: 12 }}>
                          {dateStr.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>

                        {/* Product */}
                        <div>
                          <span style={{ fontWeight: 500, color: '#1a1a1a' }}>{m.itemName}</span>
                          {m.itemSize && <span style={{ fontSize: 11, color: '#8c9196', marginLeft: 4 }}>{m.itemSize.replace('x', '×')}</span>}
                        </div>

                        {/* Color */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <div style={{
                            width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                            border: '1px solid #e1e3e5',
                            background:
                              m.itemColor?.toLowerCase().includes('zwart') || m.itemColor?.toLowerCase().includes('black') ? '#1a1a1a' :
                              m.itemColor?.toLowerCase().includes('wit') || m.itemColor?.toLowerCase().includes('white') || m.itemColor?.includes('8222') ? '#fff' :
                              m.itemColor?.toLowerCase().includes('zilver') ? '#c0c0c0' :
                              m.itemColor?.toLowerCase().includes('walnut') ? '#8B6F47' :
                              m.itemColor?.toLowerCase().includes('pear') ? '#D4A574' :
                              '#ddd',
                          }} />
                          <span style={{ fontSize: 12, color: '#6d7175' }}>{m.itemColor}</span>
                        </div>

                        {/* Quantity */}
                        <div style={{
                          textAlign: 'center',
                          fontWeight: 700,
                          fontSize: 14,
                          color: isPositive ? '#1a7f37' : '#e51c00',
                        }}>
                          {isPositive ? '+' : ''}{m.quantity}
                        </div>

                        {/* Reason */}
                        <div style={{ color: '#6d7175', fontSize: 12 }}>
                          {m.reason || '—'}
                        </div>

                        {/* Type badge */}
                        <div>
                          <Badge variant={isPositive ? 'success' : 'warning'}>
                            {movementTypeLabel(m.type)}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div style={{
                padding: '12px 20px', borderTop: '1px solid #e1e3e5',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                fontSize: 12, color: '#8c9196',
              }}>
                <span>{allMovements.length} mutatie{allMovements.length !== 1 ? 's' : ''} totaal</span>
                <span>
                  Totaal in: +{allMovements.filter((m: any) => m.quantity > 0).reduce((s: number, m: any) => s + m.quantity, 0)} ·
                  Totaal uit: {allMovements.filter((m: any) => m.quantity < 0).reduce((s: number, m: any) => s + m.quantity, 0)}
                </span>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Cost Distribution Panel */}
      {showCostDistribute && (
        <Card style={{ marginBottom: 16, borderColor: '#e8c547' }}>
          <div style={{ padding: '20px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#1a1a1a', margin: '0 0 4px' }}>
              💰 Kosten verdelen over alle producten
            </h3>
            <p style={{ fontSize: 13, color: '#6d7175', margin: '0 0 16px' }}>
              Verdeel extra kosten (verzending, douane, import, etc.) over alle voorraadartikelen.
              De inkoopprijs per stuk wordt bijgewerkt.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
              {/* Amount */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Bedrag (EUR) *
                </label>
                <input
                  type="number"
                  value={costAmount}
                  onChange={e => setCostAmount(e.target.value)}
                  placeholder="4000"
                  min="0"
                  step="0.01"
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 16, fontWeight: 600, outline: 'none',
                    background: 'white', color: '#1a1a1a', boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Label */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Omschrijving
                </label>
                <input
                  type="text"
                  value={costLabel}
                  onChange={e => setCostLabel(e.target.value)}
                  placeholder="bijv. Verzendkosten"
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none',
                    background: 'white', color: '#1a1a1a', boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Method */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Verdeelmethode
                </label>
                <select
                  value={costMethod}
                  onChange={e => setCostMethod(e.target.value as 'proportional' | 'per_unit')}
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none',
                    background: 'white', color: '#1a1a1a', boxSizing: 'border-box',
                  }}
                >
                  <option value="proportional">Proportioneel (op basis van waarde)</option>
                  <option value="per_unit">Gelijk per stuk</option>
                </select>
              </div>
            </div>

            {/* Preview */}
            {costAmount && Number(costAmount) > 0 && (
              <div style={{
                background: '#fffbe6', border: '1px solid #e8c547', borderRadius: 10,
                padding: '14px 18px', marginBottom: 16,
              }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#916a00', marginBottom: 10 }}>
                  📊 Voorbeeld verdeling van €{Number(costAmount).toLocaleString('nl-NL', { minimumFractionDigits: 2 })}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '6px 20px', fontSize: 13 }}>
                  {(() => {
                    const amount = Number(costAmount);
                    const totalValue = items.reduce((s: number, i: any) => s + (i.quantity * i.costPrice), 0);
                    const totalUnits = items.reduce((s: number, i: any) => s + i.quantity, 0);
                    // Show per unique price point
                    const pricePoints = new Map<number, { names: string[]; qty: number }>();
                    for (const item of items) {
                      if (item.quantity === 0) continue;
                      const existing = pricePoints.get(item.costPrice);
                      if (existing) {
                        if (!existing.names.includes(item.name)) existing.names.push(item.name);
                        existing.qty += item.quantity;
                      } else {
                        pricePoints.set(item.costPrice, { names: [item.name], qty: item.quantity });
                      }
                    }
                    return Array.from(pricePoints.entries()).sort((a, b) => b[0] - a[0]).map(([price, info]) => {
                      const extraPerUnit = costMethod === 'proportional'
                        ? (price / totalValue) * amount
                        : amount / totalUnits;
                      const newPrice = Math.round((price + extraPerUnit) * 100) / 100;
                      return (
                        <div key={price} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                          <span style={{ color: '#6d7175' }}>
                            {info.names[0]}{info.names.length > 1 ? ` (+${info.names.length - 1})` : ''} ({info.qty}×)
                          </span>
                          <span style={{ fontWeight: 600, color: '#1a1a1a' }}>
                            €{price.toFixed(2)} → <span style={{ color: '#916a00' }}>€{newPrice.toFixed(2)}</span>
                            {' '}
                            <span style={{ fontSize: 11, color: '#8c9196' }}>(+€{extraPerUnit.toFixed(2)})</span>
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
                <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid #e8c547', display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 13 }}>
                  <span style={{ color: '#6d7175' }}>Nieuwe totale voorraadwaarde:</span>
                  <span style={{ color: '#1a1a1a' }}>
                    €{(items.reduce((s: number, i: any) => s + (i.quantity * i.costPrice), 0) + Number(costAmount)).toLocaleString('nl-NL', { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleDistributeCosts}
                disabled={costDistributing || !costAmount || Number(costAmount) <= 0}
                style={{
                  padding: '8px 20px', background: '#916a00', color: 'white',
                  border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  opacity: (costDistributing || !costAmount || Number(costAmount) <= 0) ? 0.5 : 1,
                }}
              >
                {costDistributing ? 'Bezig met verdelen...' : `Verdeel €${Number(costAmount || 0).toLocaleString('nl-NL')}`}
              </button>
              <button
                onClick={() => { setShowCostDistribute(false); setCostResult(null); }}
                style={{
                  padding: '8px 20px', background: '#f6f6f7', color: '#1a1a1a',
                  border: '1px solid #c9cccf', borderRadius: 8, fontSize: 13, fontWeight: 500,
                }}
              >
                Annuleren
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Cost Distribution Result */}
      {costResult && (
        <Card style={{ marginBottom: 16, borderColor: '#c8e6c9' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #c8e6c9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 28, height: 28, background: '#e4f5e9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                ✅
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#1a7f37' }}>
                  €{costResult.amount.toLocaleString('nl-NL', { minimumFractionDigits: 2 })} verdeeld — {costResult.label}
                </div>
                <div style={{ fontSize: 12, color: '#6d7175' }}>
                  {costResult.method === 'proportional' ? 'Proportioneel' : 'Gelijk per stuk'} over {costResult.updates.length} items
                </div>
              </div>
            </div>
            <button
              onClick={() => setCostResult(null)}
              style={{ background: 'none', border: 'none', fontSize: 18, color: '#6d7175', padding: '0 4px' }}
            >
              ×
            </button>
          </div>
          <div style={{ maxHeight: 300, overflowY: 'auto' }}>
            {/* Header */}
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 120px 80px 80px 80px',
              padding: '8px 20px', fontSize: 11, fontWeight: 600, color: '#8c9196',
              textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '1px solid #e1e3e5',
            }}>
              <span>Item</span>
              <span>Kleur</span>
              <span style={{ textAlign: 'right' }}>Was</span>
              <span style={{ textAlign: 'right' }}>+Extra</span>
              <span style={{ textAlign: 'right' }}>Nieuw</span>
            </div>
            {costResult.updates.map((u: any, i: number) => (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '1fr 120px 80px 80px 80px',
                padding: '8px 20px', borderBottom: '1px solid #f6f6f7',
                fontSize: 13, alignItems: 'center',
              }}>
                <div style={{ fontWeight: 500, color: '#1a1a1a' }}>{u.name} <span style={{ fontSize: 11, color: '#8c9196' }}>({u.qty}×)</span></div>
                <div style={{ color: '#6d7175' }}>{u.color}</div>
                <div style={{ textAlign: 'right', color: '#8c9196' }}>€{u.oldPrice.toFixed(2)}</div>
                <div style={{ textAlign: 'right', color: '#916a00', fontWeight: 600 }}>+€{u.extra.toFixed(2)}</div>
                <div style={{ textAlign: 'right', color: '#1a7f37', fontWeight: 700 }}>€{u.newPrice.toFixed(2)}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Import PI Dialog */}
      {showImport && (
        <Card style={{ marginBottom: 16, borderColor: '#bfdbfe' }}>
          <div style={{ padding: '20px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#1a1a1a', margin: '0 0 8px' }}>
              📦 Shenghua PI Importeren
            </h3>
            <p style={{ fontSize: 13, color: '#6d7175', margin: '0 0 16px' }}>
              Importeer de voorraaddata uit PI SH20251027XDL001 (27 okt 2025).
              Dit maakt 33 voorraad items aan op basis van de bestelling:
            </p>
            <div style={{ background: '#f6f6f7', borderRadius: 8, padding: '12px 16px', marginBottom: 16, fontSize: 13 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 20px' }}>
                <div><strong>DeskPro Frames (SHB320-D650):</strong> 105 stuks (3 kleuren)</div>
                <div><strong>DeskOne Frames (SHB210-Z500):</strong> 55 stuks (3 kleuren)</div>
                <div><strong>DeskPro Bladen:</strong> 160 stuks (4 maten × 4 kleuren)</div>
                <div><strong>DeskOne Bladen:</strong> 16 stuks (3 maten × 3 kleuren)</div>
              </div>
              <div style={{ marginTop: 8, fontWeight: 600, color: '#1a1a1a' }}>
                Totaal: 336 stuks · Waarde: $21.555,00 USD
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={handleImportPI}
                disabled={importLoading}
                style={{
                  padding: '8px 20px', background: '#1a7f37', color: 'white',
                  border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  opacity: importLoading ? 0.6 : 1,
                }}
              >
                {importLoading ? 'Bezig met importeren...' : 'Importeer voorraad'}
              </button>
              <button
                onClick={() => setShowImport(false)}
                style={{
                  padding: '8px 20px', background: '#f6f6f7', color: '#1a1a1a',
                  border: '1px solid #c9cccf', borderRadius: 8, fontSize: 13, fontWeight: 500,
                }}
              >
                Annuleren
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Create / Edit Form */}
      {showForm && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ padding: '20px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px' }}>
              {editingId ? 'Voorraaditem bewerken' : 'Nieuw voorraaditem'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              {/* Category */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Categorie *
                </label>
                <select
                  value={formCategory}
                  onChange={e => setFormCategory(e.target.value as 'frame' | 'desktop')}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                >
                  <option value="frame">Frame</option>
                  <option value="desktop">Bureaublad</option>
                </select>
              </div>

              {/* SKU */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  SKU *
                </label>
                <input
                  type="text"
                  value={formSku}
                  onChange={e => setFormSku(e.target.value)}
                  placeholder="bijv. SHB320-D650-BLK"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Name */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Naam *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="bijv. DeskPro Frame"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Model */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Model</label>
                <input
                  type="text"
                  value={formModel}
                  onChange={e => setFormModel(e.target.value)}
                  placeholder="bijv. SHB320-D650"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Color */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Kleur</label>
                <input
                  type="text"
                  value={formColor}
                  onChange={e => setFormColor(e.target.value)}
                  placeholder="bijv. Zwart, Wit, Cairo Walnut"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Size (for desktops) */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Afmeting</label>
                <input
                  type="text"
                  value={formSize}
                  onChange={e => setFormSize(e.target.value)}
                  placeholder="bijv. 1400x700"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Quantity */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Aantal</label>
                <input
                  type="number"
                  value={formQuantity}
                  onChange={e => setFormQuantity(e.target.value)}
                  placeholder="0"
                  min="0"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Cost Price */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Inkoopprijs (EUR)</label>
                <input
                  type="number"
                  value={formCostPrice}
                  onChange={e => setFormCostPrice(e.target.value)}
                  placeholder="0.00"
                  min="0"
                  step="0.01"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Min Stock */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Min. voorraad</label>
                <input
                  type="number"
                  value={formMinStock}
                  onChange={e => setFormMinStock(e.target.value)}
                  placeholder="5"
                  min="0"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Supplier */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Leverancier</label>
                <input
                  type="text"
                  value={formSupplier}
                  onChange={e => setFormSupplier(e.target.value)}
                  placeholder="Shenghua"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Supplier Ref */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Leverancier ref.</label>
                <input
                  type="text"
                  value={formSupplierRef}
                  onChange={e => setFormSupplierRef(e.target.value)}
                  placeholder="bijv. PI SH20251027XDL001"
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                />
              </div>

              {/* Linked Products */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Gekoppeld product</label>
                <select
                  value={formLinkedProducts[0] || ''}
                  onChange={e => setFormLinkedProducts(e.target.value ? [e.target.value] : [])}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
                >
                  <option value="">— Geen koppeling —</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Description */}
            <div style={{ marginTop: 12 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Omschrijving</label>
              <textarea
                value={formDescription}
                onChange={e => setFormDescription(e.target.value)}
                placeholder="Specificaties, bijv. Load capacity: 120kg, Speed: 35mm/s"
                rows={2}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box', resize: 'vertical' }}
              />
            </div>

            {/* Notes */}
            <div style={{ marginTop: 8 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>Notities</label>
              <input
                type="text"
                value={formNotes}
                onChange={e => setFormNotes(e.target.value)}
                placeholder="Optionele notities"
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a', boxSizing: 'border-box' }}
              />
            </div>

            {formError && (
              <div style={{ marginTop: 12, padding: '8px 12px', background: '#fce4e4', borderRadius: 8, fontSize: 13, color: '#e51c00' }}>
                {formError}
              </div>
            )}

            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button
                onClick={handleSubmit}
                disabled={formLoading}
                style={{
                  padding: '8px 20px', background: '#1a1a1a', color: 'white',
                  border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  opacity: formLoading ? 0.6 : 1,
                }}
              >
                {formLoading ? 'Opslaan...' : (editingId ? 'Bijwerken' : 'Aanmaken')}
              </button>
              <button
                onClick={() => { resetForm(); setShowForm(false); }}
                style={{
                  padding: '8px 20px', background: '#f6f6f7', color: '#1a1a1a',
                  border: '1px solid #c9cccf', borderRadius: 8, fontSize: 13, fontWeight: 500,
                }}
              >
                Annuleren
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Filter & Search */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: '12px 16px', display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {(['all', 'frame', 'desktop'] as const).map(cat => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                style={{
                  padding: '6px 14px',
                  background: filterCategory === cat ? '#1a1a1a' : '#f6f6f7',
                  color: filterCategory === cat ? 'white' : '#6d7175',
                  border: filterCategory === cat ? 'none' : '1px solid #e1e3e5',
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 500,
                }}
              >
                {cat === 'all' ? 'Alles' : cat === 'frame' ? 'Frames' : 'Bureaubladen'}
              </button>
            ))}
          </div>
          <div style={{ position: 'relative', flex: 1 }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#8c9196' }}>
              {Icons.search}
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Zoek op naam, SKU, kleur..."
              style={{
                width: '100%',
                padding: '8px 12px 8px 38px',
                border: '1px solid #c9cccf',
                borderRadius: 8,
                fontSize: 14,
                outline: 'none',
                background: 'white',
                color: '#1a1a1a',
              }}
            />
          </div>
        </div>
      </Card>

      {/* Grouped Inventory */}
      {sortedItems.length === 0 ? (
        <EmptyState
          icon={Icons.inventory}
          title={items.length === 0 ? 'Geen voorraad' : 'Geen resultaten'}
          description={items.length === 0 ? 'Importeer de Shenghua PI data of voeg items handmatig toe.' : 'Pas je filters aan.'}
          action={items.length === 0 ? (
            <button
              onClick={() => setShowImport(true)}
              style={{
                padding: '8px 20px', background: '#1a1a1a', color: 'white',
                border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
              }}
            >
              Importeer PI Data
            </button>
          ) : undefined}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {groups.map((group, gi) => (
            <Card key={gi}>
              {/* Group Header */}
              <div style={{
                padding: '14px 20px',
                background: '#fafbfb',
                borderBottom: '1px solid #e1e3e5',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a' }}>{group.title}</div>
                  <div style={{ fontSize: 12, color: '#8c9196', marginTop: 2 }}>{group.subtitle}</div>
                </div>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 18, fontWeight: 700, color: '#1a1a1a' }}>{group.totalQty}</div>
                    <div style={{ fontSize: 11, color: '#8c9196' }}>stuks totaal</div>
                  </div>
                  <div style={{ width: 1, height: 30, background: '#e1e3e5' }} />
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#6d7175' }}>€{group.totalValue.toLocaleString('nl-NL', { minimumFractionDigits: 2 })}</div>
                    <div style={{ fontSize: 11, color: '#8c9196' }}>waarde</div>
                  </div>
                </div>
              </div>

              {/* Column Header */}
              <div style={{
                display: 'grid', gridTemplateColumns: '1fr 130px 80px 120px 90px 70px',
                padding: '8px 20px', borderBottom: '1px solid #e1e3e5',
                fontSize: 11, fontWeight: 600, color: '#8c9196', textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}>
                <span>Kleur</span>
                <span>SKU</span>
                <span>Maat</span>
                <span style={{ textAlign: 'center' }}>Voorraad</span>
                <span style={{ textAlign: 'right' }}>Stuksprijs</span>
                <span></span>
              </div>

              {/* Items */}
              {group.items.map((item: any) => {
                const isLowStock = item.quantity <= item.minStockLevel;
                const isOutOfStock = item.quantity === 0;
                const isExpanded = showMovements === item.id;
                const isAdjusting = adjustingId === item.id;

                return (
                  <div key={item.id}>
                    {/* Main row */}
                    <div
                      style={{
                        display: 'grid', gridTemplateColumns: '1fr 130px 80px 120px 90px 70px',
                        padding: '10px 20px',
                        borderBottom: (isAdjusting || isExpanded) ? 'none' : '1px solid #f6f6f7',
                        alignItems: 'center',
                        background: isOutOfStock ? '#fff5f5' : isLowStock ? '#fffbe6' : 'white',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={e => { if (!isOutOfStock && !isLowStock) (e.currentTarget as HTMLElement).style.background = '#fafbfb'; }}
                      onMouseLeave={e => { if (!isOutOfStock && !isLowStock) (e.currentTarget as HTMLElement).style.background = 'white'; }}
                    >
                      {/* Color */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{
                          width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
                          border: '1px solid #e1e3e5',
                          background:
                            item.color?.toLowerCase().includes('zwart') || item.color?.toLowerCase().includes('black') ? '#1a1a1a' :
                            item.color?.toLowerCase().includes('wit') || item.color?.toLowerCase().includes('white') || item.color?.includes('8222') ? '#fff' :
                            item.color?.toLowerCase().includes('zilver') || item.color?.toLowerCase().includes('silver') ? '#c0c0c0' :
                            item.color?.toLowerCase().includes('walnut') ? '#8B6F47' :
                            item.color?.toLowerCase().includes('pear') ? '#D4A574' :
                            '#ddd',
                        }} />
                        <span style={{ fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{item.color}</span>
                      </div>

                      {/* SKU */}
                      <div style={{ fontSize: 11, color: '#8c9196', fontFamily: 'monospace' }}>{item.sku}</div>

                      {/* Size */}
                      <div style={{ fontSize: 13, color: '#6d7175' }}>{item.size ? item.size.replace('x', '×') : '—'}</div>

                      {/* Quantity with inline +/- */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                        <button
                          onClick={() => {
                            setAdjustQty('-1');
                            setAdjustReason('');
                            // Quick decrement
                            fetch('/api/admin/inventory', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
                              body: JSON.stringify({ id: item.id, action: 'adjust', quantity: -1, type: 'sale', reason: 'Snelle afname' }),
                            }).then(() => onRefresh());
                          }}
                          style={{
                            width: 26, height: 26, borderRadius: 6, border: '1px solid #e1e3e5',
                            background: '#f6f6f7', fontSize: 14, fontWeight: 700, color: '#6d7175',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', transition: 'all 0.15s',
                          }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#e1e3e5'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#f6f6f7'; }}
                        >
                          −
                        </button>
                        <div style={{
                          minWidth: 40, textAlign: 'center',
                          fontSize: 16, fontWeight: 700,
                          color: isOutOfStock ? '#e51c00' : isLowStock ? '#916a00' : '#1a1a1a',
                        }}>
                          {item.quantity}
                        </div>
                        <button
                          onClick={() => {
                            setAdjustQty('1');
                            setAdjustReason('');
                            // Quick increment
                            fetch('/api/admin/inventory', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
                              body: JSON.stringify({ id: item.id, action: 'adjust', quantity: 1, type: 'purchase', reason: 'Snelle toename' }),
                            }).then(() => onRefresh());
                          }}
                          style={{
                            width: 26, height: 26, borderRadius: 6, border: '1px solid #e1e3e5',
                            background: '#f6f6f7', fontSize: 14, fontWeight: 700, color: '#6d7175',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            cursor: 'pointer', transition: 'all 0.15s',
                          }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#e1e3e5'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#f6f6f7'; }}
                        >
                          +
                        </button>
                        {isLowStock && !isOutOfStock && (
                          <span style={{ fontSize: 10, color: '#916a00', fontWeight: 700, marginLeft: 2 }}>⚠️</span>
                        )}
                        {isOutOfStock && (
                          <span style={{ fontSize: 10, color: '#e51c00', fontWeight: 700, marginLeft: 2 }}>❌</span>
                        )}
                      </div>

                      {/* Cost Price */}
                      <div style={{ textAlign: 'right', fontSize: 13, color: '#6d7175' }}>
                        €{item.costPrice?.toFixed(2)}
                      </div>

                      {/* Actions — compact icon row */}
                      <div style={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => {
                            setAdjustingId(isAdjusting ? null : item.id);
                            setAdjustQty('');
                            setAdjustReason('');
                            if (isExpanded) setShowMovements(null);
                          }}
                          title="Aantal instellen"
                          style={{
                            width: 26, height: 26, borderRadius: 6, fontSize: 12,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: isAdjusting ? '#1a56db' : 'transparent',
                            color: isAdjusting ? 'white' : '#8c9196',
                            border: 'none',
                          }}
                        >
                          ±
                        </button>
                        <button
                          onClick={() => {
                            if (isExpanded) { setShowMovements(null); } else { loadMovements(item.id); }
                            if (isAdjusting) setAdjustingId(null);
                          }}
                          title="Geschiedenis"
                          style={{
                            width: 26, height: 26, borderRadius: 6, fontSize: 11,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: isExpanded ? '#1a1a1a' : 'transparent',
                            color: isExpanded ? 'white' : '#8c9196',
                            border: 'none',
                          }}
                        >
                          📋
                        </button>
                        <button
                          onClick={() => openEditForm(item)}
                          title="Bewerken"
                          style={{
                            width: 26, height: 26, borderRadius: 6, fontSize: 11,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            background: 'transparent', color: '#8c9196',
                            border: 'none',
                          }}
                        >
                          ✏️
                        </button>
                      </div>
                    </div>

                    {/* Inline adjust panel */}
                    {isAdjusting && (
                      <div style={{
                        padding: '10px 20px',
                        background: '#f0f7ff',
                        borderBottom: '1px solid #bfdbfe',
                        display: 'flex', alignItems: 'center', gap: 10,
                      }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#1a56db', whiteSpace: 'nowrap' }}>Stel voorraad in:</span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {[-10, -5, -1, 1, 5, 10].map(n => (
                            <button
                              key={n}
                              onClick={() => setAdjustQty(String(n))}
                              style={{
                                padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                                background: adjustQty === String(n) ? '#1a56db' : 'white',
                                color: adjustQty === String(n) ? 'white' : (n > 0 ? '#1a7f37' : '#e51c00'),
                                border: `1px solid ${adjustQty === String(n) ? '#1a56db' : '#e1e3e5'}`,
                              }}
                            >
                              {n > 0 ? '+' : ''}{n}
                            </button>
                          ))}
                        </div>
                        <input
                          type="number"
                          value={adjustQty}
                          onChange={e => setAdjustQty(e.target.value)}
                          placeholder="Anders"
                          style={{
                            width: 70, padding: '4px 8px', border: '1px solid #bfdbfe',
                            borderRadius: 6, fontSize: 13, outline: 'none', background: 'white', color: '#1a1a1a',
                            textAlign: 'center',
                          }}
                        />
                        <input
                          type="text"
                          value={adjustReason}
                          onChange={e => setAdjustReason(e.target.value)}
                          placeholder="Reden (optioneel)"
                          style={{
                            flex: 1, padding: '4px 8px', border: '1px solid #bfdbfe',
                            borderRadius: 6, fontSize: 13, outline: 'none', background: 'white', color: '#1a1a1a',
                          }}
                        />
                        <button
                          onClick={() => handleAdjustStock(item.id)}
                          disabled={!adjustQty || Number(adjustQty) === 0}
                          style={{
                            padding: '5px 14px', background: '#1a56db', color: 'white',
                            border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600,
                            opacity: (!adjustQty || Number(adjustQty) === 0) ? 0.4 : 1,
                          }}
                        >
                          Opslaan
                        </button>
                      </div>
                    )}

                    {/* Expandable movement history */}
                    {isExpanded && (
                      <div style={{
                        borderBottom: '1px solid #e1e3e5',
                        background: '#fafbfb',
                      }}>
                        {movements.length === 0 ? (
                          <div style={{ padding: '16px 20px', textAlign: 'center', fontSize: 13, color: '#8c9196' }}>
                            Nog geen mutaties geregistreerd
                          </div>
                        ) : (
                          <div style={{ padding: '8px 20px 12px' }}>
                            <div style={{ fontSize: 11, fontWeight: 600, color: '#8c9196', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
                              Geschiedenis
                            </div>
                            {movements.slice(0, 10).map((m: any) => (
                              <div key={m.id} style={{
                                display: 'flex', alignItems: 'center', gap: 10,
                                padding: '5px 0', borderBottom: '1px solid #f1f2f3',
                              }}>
                                <div style={{
                                  width: 40, fontSize: 12, fontWeight: 700, textAlign: 'center',
                                  color: m.quantity > 0 ? '#1a7f37' : '#e51c00',
                                }}>
                                  {m.quantity > 0 ? '+' : ''}{m.quantity}
                                </div>
                                <Badge variant={m.quantity > 0 ? 'success' : 'warning'}>
                                  {movementTypeLabel(m.type)}
                                </Badge>
                                <div style={{ flex: 1, fontSize: 12, color: '#6d7175' }}>
                                  {m.reason || '—'}
                                </div>
                                <div style={{ fontSize: 11, color: '#8c9196', whiteSpace: 'nowrap' }}>
                                  {new Date(m.createdAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}{' '}
                                  {new Date(m.createdAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}
                                </div>
                              </div>
                            ))}
                            {movements.length > 10 && (
                              <div style={{ padding: '6px 0', fontSize: 12, color: '#8c9196', textAlign: 'center' }}>
                                ... en {movements.length - 10} eerdere mutaties
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </Card>
          ))}

          {/* Summary footer */}
          <div style={{ padding: '8px 0', fontSize: 13, color: '#8c9196', display: 'flex', justifyContent: 'space-between' }}>
            <span>{sortedItems.length} item{sortedItems.length !== 1 ? 's' : ''} in {groups.length} groep{groups.length !== 1 ? 'en' : ''}</span>
            <span>
              Totaal: {sortedItems.reduce((sum: number, i: any) => sum + i.quantity, 0)} stuks ·
              Waarde: €{sortedItems.reduce((sum: number, i: any) => sum + (i.quantity * i.costPrice), 0).toLocaleString('nl-NL', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// DISCOUNT CODES PAGE
// ============================================================
function DiscountCodesPage({ discounts, loading, onRefresh, secret }: {
  discounts: any[];
  loading: boolean;
  onRefresh: () => void;
  secret: string;
}) {
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Form fields
  const [formCode, setFormCode] = useState('');
  const [formType, setFormType] = useState<'percentage' | 'fixed'>('percentage');
  const [formValue, setFormValue] = useState('');
  const [formMinOrder, setFormMinOrder] = useState('');
  const [formMaxUses, setFormMaxUses] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [formExpires, setFormExpires] = useState('');

  const resetForm = () => {
    setFormCode('');
    setFormType('percentage');
    setFormValue('');
    setFormMinOrder('');
    setFormMaxUses('');
    setFormActive(true);
    setFormExpires('');
    setEditingId(null);
    setFormError('');
  };

  const openEditForm = (d: any) => {
    setFormCode(d.code);
    setFormType(d.type);
    setFormValue(String(d.value));
    setFormMinOrder(d.minOrderAmount ? String(d.minOrderAmount) : '');
    setFormMaxUses(d.maxUses ? String(d.maxUses) : '');
    setFormActive(d.active);
    setFormExpires(d.expiresAt ? d.expiresAt.slice(0, 10) : '');
    setEditingId(d.id);
    setShowForm(true);
    setFormError('');
  };

  const handleSubmit = async () => {
    if (!formCode.trim()) { setFormError('Code is verplicht'); return; }
    if (!formValue || Number(formValue) <= 0) { setFormError('Waarde moet groter dan 0 zijn'); return; }

    setFormLoading(true);
    setFormError('');

    try {
      const payload: any = {
        code: formCode.trim().toUpperCase(),
        type: formType,
        value: Number(formValue),
        active: formActive,
      };
      if (formMinOrder) payload.minOrderAmount = Number(formMinOrder);
      if (formMaxUses) payload.maxUses = Number(formMaxUses);
      if (formExpires) payload.expiresAt = new Date(formExpires).toISOString();

      if (editingId) {
        payload.id = editingId;
        const res = await fetch('/api/admin/discount-codes', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!data.success) { setFormError(data.error || 'Fout bij bijwerken'); return; }
      } else {
        const res = await fetch('/api/admin/discount-codes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!data.success) { setFormError(data.error || 'Fout bij aanmaken'); return; }
      }

      resetForm();
      setShowForm(false);
      onRefresh();
    } catch (e: any) {
      setFormError(e.message || 'Onbekende fout');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/discount-codes?id=${id}&secret=${encodeURIComponent(secret)}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setDeleteConfirmId(null);
        onRefresh();
      }
    } catch (e) { console.error(e); }
  };

  const handleToggleActive = async (d: any) => {
    try {
      const res = await fetch('/api/admin/discount-codes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
        body: JSON.stringify({ id: d.id, active: !d.active }),
      });
      const data = await res.json();
      if (data.success) onRefresh();
    } catch (e) { console.error(e); }
  };

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, color: '#1a1a1a', margin: 0 }}>Kortingscodes</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={onRefresh}
            style={{
              padding: '8px 16px', background: '#f6f6f7', border: '1px solid #c9cccf',
              borderRadius: 8, fontSize: 13, fontWeight: 500, color: '#1a1a1a',
            }}
          >
            Ververs
          </button>
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            style={{
              padding: '8px 16px', background: '#1a1a1a', color: 'white',
              border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
            }}
          >
            + Nieuwe code
          </button>
        </div>
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <Card style={{ marginBottom: 16 }}>
          <div style={{ padding: '20px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#1a1a1a', margin: '0 0 16px' }}>
              {editingId ? 'Kortingscode bewerken' : 'Nieuwe kortingscode'}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {/* Code */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Code *
                </label>
                <input
                  type="text"
                  value={formCode}
                  onChange={e => setFormCode(e.target.value.toUpperCase())}
                  placeholder="bijv. KORTING10"
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Type */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Type *
                </label>
                <select
                  value={formType}
                  onChange={e => setFormType(e.target.value as 'percentage' | 'fixed')}
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a',
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Vast bedrag (€)</option>
                </select>
              </div>

              {/* Value */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Waarde * {formType === 'percentage' ? '(%)' : '(€)'}
                </label>
                <input
                  type="number"
                  value={formValue}
                  onChange={e => setFormValue(e.target.value)}
                  placeholder={formType === 'percentage' ? 'bijv. 10' : 'bijv. 25.00'}
                  min="0"
                  step={formType === 'percentage' ? '1' : '0.01'}
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Min order amount */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Min. bestelbedrag (€)
                </label>
                <input
                  type="number"
                  value={formMinOrder}
                  onChange={e => setFormMinOrder(e.target.value)}
                  placeholder="Optioneel"
                  min="0"
                  step="0.01"
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Max uses */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Max. gebruik (0 = onbeperkt)
                </label>
                <input
                  type="number"
                  value={formMaxUses}
                  onChange={e => setFormMaxUses(e.target.value)}
                  placeholder="Optioneel"
                  min="0"
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Expiry */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#1a1a1a', marginBottom: 4 }}>
                  Vervaldatum
                </label>
                <input
                  type="date"
                  value={formExpires}
                  onChange={e => setFormExpires(e.target.value)}
                  style={{
                    width: '100%', padding: '8px 12px', border: '1px solid #c9cccf',
                    borderRadius: 8, fontSize: 14, outline: 'none', background: 'white', color: '#1a1a1a',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>

            {/* Active toggle */}
            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => setFormActive(!formActive)}
                style={{
                  width: 40, height: 22, borderRadius: 11, border: 'none',
                  background: formActive ? '#1a7f37' : '#c9cccf',
                  position: 'relative', transition: 'background 0.2s',
                  cursor: 'pointer',
                }}
              >
                <div style={{
                  width: 18, height: 18, borderRadius: '50%', background: 'white',
                  position: 'absolute', top: 2,
                  left: formActive ? 20 : 2,
                  transition: 'left 0.2s',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                }} />
              </button>
              <span style={{ fontSize: 13, color: '#1a1a1a' }}>
                {formActive ? 'Actief' : 'Inactief'}
              </span>
            </div>

            {formError && (
              <div style={{ marginTop: 12, padding: '8px 12px', background: '#fce4e4', borderRadius: 8, fontSize: 13, color: '#e51c00' }}>
                {formError}
              </div>
            )}

            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button
                onClick={handleSubmit}
                disabled={formLoading}
                style={{
                  padding: '8px 20px', background: '#1a1a1a', color: 'white',
                  border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
                  opacity: formLoading ? 0.6 : 1,
                }}
              >
                {formLoading ? 'Opslaan...' : (editingId ? 'Bijwerken' : 'Aanmaken')}
              </button>
              <button
                onClick={() => { resetForm(); setShowForm(false); }}
                style={{
                  padding: '8px 20px', background: '#f6f6f7', color: '#1a1a1a',
                  border: '1px solid #c9cccf', borderRadius: 8, fontSize: 13, fontWeight: 500,
                }}
              >
                Annuleren
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* List */}
      {discounts.length === 0 ? (
        <EmptyState
          icon={Icons.discount}
          title="Geen kortingscodes"
          description="Maak een kortingscode aan om korting te geven aan je klanten."
          action={
            <button
              onClick={() => { resetForm(); setShowForm(true); }}
              style={{
                padding: '8px 20px', background: '#1a1a1a', color: 'white',
                border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600,
              }}
            >
              Eerste code aanmaken
            </button>
          }
        />
      ) : (
        <Card>
          {/* Table Header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '1fr 100px 100px 80px 80px 100px 80px',
            padding: '10px 20px', borderBottom: '1px solid #e1e3e5',
            fontSize: 12, fontWeight: 600, color: '#6d7175', textTransform: 'uppercase',
            letterSpacing: '0.04em',
          }}>
            <span>Code</span>
            <span>Type</span>
            <span>Waarde</span>
            <span>Gebruikt</span>
            <span>Status</span>
            <span>Vervalt</span>
            <span></span>
          </div>

          {discounts.map(d => (
            <div
              key={d.id}
              style={{
                display: 'grid', gridTemplateColumns: '1fr 100px 100px 80px 80px 100px 80px',
                padding: '14px 20px', borderBottom: '1px solid #f6f6f7',
                alignItems: 'center', transition: 'background 0.1s',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#fafbfb'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'white'; }}
            >
              {/* Code */}
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a', fontFamily: 'monospace', letterSpacing: 1 }}>
                  {d.code}
                </div>
                {d.minOrderAmount && (
                  <div style={{ fontSize: 11, color: '#8c9196', marginTop: 2 }}>
                    Min. €{d.minOrderAmount.toFixed(2)}
                  </div>
                )}
              </div>

              {/* Type */}
              <div style={{ fontSize: 13, color: '#6d7175' }}>
                {d.type === 'percentage' ? 'Percentage' : 'Vast bedrag'}
              </div>

              {/* Value */}
              <div style={{ fontSize: 14, fontWeight: 600, color: '#1a1a1a' }}>
                {d.type === 'percentage' ? `${d.value}%` : `€${d.value.toFixed(2)}`}
              </div>

              {/* Used */}
              <div style={{ fontSize: 13, color: '#6d7175' }}>
                {d.usedCount}{d.maxUses ? `/${d.maxUses}` : ''}
              </div>

              {/* Status */}
              <div>
                <button
                  onClick={() => handleToggleActive(d)}
                  title={d.active ? 'Klik om te deactiveren' : 'Klik om te activeren'}
                  style={{ background: 'none', border: 'none', padding: 0 }}
                >
                  <Badge variant={d.active ? 'success' : 'default'}>
                    {d.active ? 'Actief' : 'Inactief'}
                  </Badge>
                </button>
              </div>

              {/* Expires */}
              <div style={{ fontSize: 12, color: '#6d7175' }}>
                {d.expiresAt
                  ? new Date(d.expiresAt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' })
                  : '—'}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                {deleteConfirmId === d.id ? (
                  <>
                    <button
                      onClick={() => handleDelete(d.id)}
                      style={{
                        padding: '4px 10px', background: '#e51c00', color: 'white',
                        border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 500,
                      }}
                    >
                      Ja
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(null)}
                      style={{
                        padding: '4px 10px', background: '#f1f2f3', color: '#1a1a1a',
                        border: 'none', borderRadius: 6, fontSize: 12,
                      }}
                    >
                      Nee
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => openEditForm(d)}
                      style={{
                        background: 'none', border: 'none', color: '#2c6ecb',
                        padding: '4px 8px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                      }}
                    >
                      Bewerk
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(d.id)}
                      style={{
                        background: 'none', border: 'none', color: '#8c9196',
                        padding: 4, borderRadius: 6, display: 'flex',
                        transition: 'color 0.15s',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#e51c00'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#8c9196'; }}
                    >
                      {Icons.trash}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          <div style={{ padding: '12px 20px', fontSize: 13, color: '#8c9196' }}>
            {discounts.length} kortingscode{discounts.length !== 1 ? 's' : ''}
          </div>
        </Card>
      )}
    </div>
  );
}
