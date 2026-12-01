'use client';

import { SITE } from '@/lib/site';
import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';

// ============================================================
// Types
// ============================================================
interface ProductImage {
  url: string;
  altText?: string;
  width?: number;
  height?: number;
}

interface ProductVariant {
  id: string;
  title: string;
  price: number;
  compareAtPrice?: number | null;
  available: boolean;
  sku?: string;
  weight?: number;
  weightUnit?: string;
  selectedOptions?: { name: string; value: string }[];
  image?: ProductImage | null;
}

interface ProductOption {
  name: string;
  values: string[];
}

interface StoredProduct {
  id: string;
  handle: string;
  name: string;
  description: string;
  descriptionHtml?: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  category: string;
  productType?: string;
  vendor?: string;
  tags: string[];
  image: string;
  images: ProductImage[];
  videoUrl?: string;
  videoPoster?: string;
  stock: number;
  rating: number;
  reviews: number;
  variants: ProductVariant[];
  options: ProductOption[];
  isDeskOne?: boolean;
  isSeatPro?: boolean;
  addOns?: any[];
  seo?: { title?: string; description?: string };
  metafields?: Record<string, { value: string; type: string }>;
  createdAt: string;
  updatedAt: string;
  source: string;
  shopifyId?: string;
}

// ============================================================
// Image mapping — same logic as product page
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
    if (isDeskOne) return `/deskone/${filename.replace('.webp', '.jpg')}`;
    if (isDeskPro) return `/deskone/Photoroom-2/${filename.replace('.webp', '.jpg').replace('.png', '.jpg')}`;
  } catch { /* fallback */ }
  return url;
}

// ============================================================
// Page Component
// ============================================================
export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;

  const [secret, setSecret] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [product, setProduct] = useState<StoredProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  // Editable fields
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [compareAtPrice, setCompareAtPrice] = useState('');
  const [vendor, setVendor] = useState('');
  const [productType, setProductType] = useState('');
  const [tags, setTags] = useState('');
  const [stock, setStock] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [selectedImage, setSelectedImage] = useState(0);

  // Auth: try to get secret from sessionStorage
  useEffect(() => {
    const stored = sessionStorage.getItem('admin_secret');
    if (stored) {
      setSecret(stored);
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogin = () => {
    if (secret.trim()) {
      sessionStorage.setItem('admin_secret', secret);
      setIsAuthenticated(true);
    }
  };

  // Load product
  const loadProduct = useCallback(async () => {
    if (!secret) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}?secret=${encodeURIComponent(secret)}`);
      const data = await res.json();
      if (data.success && data.product) {
        const p = data.product;
        setProduct(p);
        setName(p.name);
        setHandle(p.handle);
        setDescription(p.description || '');
        setPrice(p.price?.toString() || '0');
        setCompareAtPrice(p.compareAtPrice?.toString() || '');
        setVendor(p.vendor || '');
        setProductType(p.productType || '');
        setTags((p.tags || []).join(', '));
        setStock(p.stock?.toString() || '0');
        setSeoTitle(p.seo?.title || '');
        setSeoDescription(p.seo?.description || '');
      } else {
        setError(data.error || 'Product niet gevonden');
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [secret, productId]);

  useEffect(() => {
    if (isAuthenticated) loadProduct();
  }, [isAuthenticated, loadProduct]);

  // Save product
  const handleSave = async () => {
    if (!product) return;
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch(`/api/admin/products/${product.id}?secret=${encodeURIComponent(secret)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          handle,
          description,
          price: parseFloat(price),
          compareAtPrice: compareAtPrice ? parseFloat(compareAtPrice) : null,
          vendor,
          productType,
          tags: tags.split(',').map(t => t.trim()).filter(Boolean),
          stock: parseInt(stock),
          seo: {
            title: seoTitle || undefined,
            description: seoDescription || undefined,
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSaved(true);
        setProduct(data.product);
        setTimeout(() => setSaved(false), 3000);
      } else {
        setError(data.error || 'Opslaan mislukt');
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  // Login screen
  if (!isAuthenticated) {
    return (
      <div style={{ all: 'unset', display: 'block', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
        <div style={{ minHeight: '100vh', background: '#f6f6f7', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: 'white', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', padding: 40, width: '100%', maxWidth: 400 }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, textAlign: 'center', margin: '0 0 24px' }}>Admin Login</h1>
            <input
              type="password" value={secret} onChange={e => setSecret(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              placeholder="Admin wachtwoord"
              style={{ width: '100%', padding: '10px 12px', border: '1px solid #c9cccf', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', color: '#1a1a1a', background: 'white' }}
              autoFocus
            />
            <button onClick={handleLogin} style={{ width: '100%', padding: 10, background: '#1a1a1a', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, marginTop: 16, cursor: 'pointer' }}>
              Inloggen
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ all: 'unset', display: 'block', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
        <div style={{ minHeight: '100vh', background: '#f6f6f7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 32, height: 32, border: '3px solid #e1e3e5', borderTopColor: '#1a1a1a', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  if (error && !product) {
    return (
      <div style={{ all: 'unset', display: 'block', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
        <div style={{ minHeight: '100vh', background: '#f6f6f7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 16, color: '#e51c00', marginBottom: 16 }}>{error}</p>
            <button onClick={() => router.push('/admin')} style={{ padding: '8px 20px', background: '#1a1a1a', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer' }}>
              Terug naar admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div style={{ all: 'unset', display: 'block', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .admin-input { width: 100%; padding: 8px 12px; border: 1px solid #c9cccf; border-radius: 8px; font-size: 14px; outline: none; background: white; color: #1a1a1a; box-sizing: border-box; font-family: inherit; }
        .admin-input:focus { border-color: #1a1a1a; box-shadow: 0 0 0 1px #1a1a1a; }
        .admin-textarea { width: 100%; padding: 8px 12px; border: 1px solid #c9cccf; border-radius: 8px; font-size: 14px; outline: none; background: white; color: #1a1a1a; box-sizing: border-box; font-family: inherit; resize: vertical; min-height: 120px; }
        .admin-textarea:focus { border-color: #1a1a1a; box-shadow: 0 0 0 1px #1a1a1a; }
        .admin-label { display: block; font-size: 13px; font-weight: 600; color: #1a1a1a; margin-bottom: 4px; }
        .admin-card { background: white; border-radius: 12px; border: 1px solid #e1e3e5; box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
        .admin-card-header { padding: 16px 20px; border-bottom: 1px solid #f1f2f3; }
        .admin-card-header h2 { font-size: 14px; font-weight: 600; color: #1a1a1a; margin: 0; }
        .admin-card-body { padding: 20px; }
        .field-group { margin-bottom: 16px; }
        .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
      `}</style>

      <div style={{ minHeight: '100vh', background: '#f6f6f7' }}>
        {/* ==================== TOP BAR ==================== */}
        <header style={{
          background: 'white', borderBottom: '1px solid #e1e3e5',
          padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'sticky', top: 0, zIndex: 30,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              onClick={() => router.push('/admin')}
              style={{ background: 'none', border: 'none', display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#6d7175', cursor: 'pointer' }}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M12.5 15l-5-5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              Producten
            </button>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M7.5 15l5-5-5-5" stroke="#c9cccf" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span style={{ fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{product.name}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {saved && (
              <span style={{ fontSize: 13, color: '#1a7f37', display: 'flex', alignItems: 'center', gap: 4, animation: 'fadeIn 0.2s ease' }}>
                <svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M16.667 5L7.5 14.167 3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                Opgeslagen
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              style={{
                padding: '8px 20px', background: saving ? '#8c9196' : '#1a1a1a', color: 'white',
                border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              {saving && <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />}
              {saving ? 'Opslaan...' : 'Opslaan'}
            </button>
          </div>
        </header>

        {/* ==================== CONTENT ==================== */}
        <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>

            {/* ==================== LEFT COLUMN ==================== */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* Title & Description */}
              <div className="admin-card">
                <div className="admin-card-body">
                  <div className="field-group">
                    <label className="admin-label">Titel</label>
                    <input className="admin-input" value={name} onChange={e => setName(e.target.value)} placeholder="Productnaam" />
                  </div>
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label className="admin-label">Beschrijving</label>
                    <textarea className="admin-textarea" value={description} onChange={e => setDescription(e.target.value)} placeholder="Productbeschrijving..." />
                  </div>
                </div>
              </div>

              {/* Media */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h2>Media</h2>
                </div>
                <div className="admin-card-body">
                  {product.images.length > 0 ? (
                    <div>
                      {/* Main image */}
                      <div style={{
                        width: '100%', aspectRatio: '1', borderRadius: 8, overflow: 'hidden',
                        border: '1px solid #e1e3e5', background: '#f6f6f7', marginBottom: 12,
                      }}>
                        <img
                          src={mapProductImage(product.images[selectedImage]?.url || product.image, product)}
                          alt={product.images[selectedImage]?.altText || product.name}
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      </div>
                      {/* Thumbnail grid */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: 8 }}>
                        {product.images.map((img, i) => (
                          <div
                            key={i}
                            onClick={() => setSelectedImage(i)}
                            style={{
                              width: '100%', aspectRatio: '1', borderRadius: 6, overflow: 'hidden',
                              border: selectedImage === i ? '2px solid #1a1a1a' : '1px solid #e1e3e5',
                              cursor: 'pointer', background: '#f6f6f7',
                            }}
                          >
                            <img src={mapProductImage(img.url, product)} alt={img.altText || ''} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ))}
                      </div>
                      {product.videoUrl && (
                        <div style={{ marginTop: 12, padding: '10px 12px', background: '#f6f6f7', borderRadius: 8, fontSize: 13, color: '#6d7175', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span>🎬</span>
                          <span>Video beschikbaar</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ padding: '40px 20px', textAlign: 'center', color: '#8c9196', border: '2px dashed #e1e3e5', borderRadius: 8 }}>
                      <p style={{ margin: 0, fontSize: 14 }}>Geen afbeeldingen</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Pricing */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h2>Prijs</h2>
                </div>
                <div className="admin-card-body">
                  <div className="field-row">
                    <div>
                      <label className="admin-label">Prijs</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6d7175', fontSize: 14 }}>€</span>
                        <input className="admin-input" style={{ paddingLeft: 28 }} type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} />
                      </div>
                    </div>
                    <div>
                      <label className="admin-label">Vergelijkingsprijs</label>
                      <div style={{ position: 'relative' }}>
                        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6d7175', fontSize: 14 }}>€</span>
                        <input className="admin-input" style={{ paddingLeft: 28 }} type="number" step="0.01" value={compareAtPrice} onChange={e => setCompareAtPrice(e.target.value)} placeholder="Optioneel" />
                      </div>
                    </div>
                  </div>
                  {compareAtPrice && parseFloat(compareAtPrice) > parseFloat(price) && (
                    <div style={{ background: '#fff5e6', borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#916a00', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>💰</span>
                      {Math.round(((parseFloat(compareAtPrice) - parseFloat(price)) / parseFloat(compareAtPrice)) * 100)}% korting
                    </div>
                  )}
                </div>
              </div>

              {/* Variants */}
              <div className="admin-card">
                <div className="admin-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2>Varianten</h2>
                  <span style={{ fontSize: 12, color: '#6d7175', background: '#f1f2f3', padding: '2px 8px', borderRadius: 6 }}>
                    {product.variants.length} variant{product.variants.length !== 1 ? 'en' : ''}
                  </span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  {product.variants.length > 0 ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid #e1e3e5' }}>
                          <th style={{ padding: '10px 20px', textAlign: 'left', fontWeight: 600, color: '#6d7175', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Variant</th>
                          {product.options.map(opt => (
                            <th key={opt.name} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#6d7175', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{opt.name}</th>
                          ))}
                          <th style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600, color: '#6d7175', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Prijs</th>
                          <th style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 600, color: '#6d7175', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>SKU</th>
                          <th style={{ padding: '10px 20px', textAlign: 'center', fontWeight: 600, color: '#6d7175', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {product.variants.map((variant, i) => (
                          <tr key={variant.id} style={{ borderBottom: '1px solid #f6f6f7' }}>
                            <td style={{ padding: '10px 20px', display: 'flex', alignItems: 'center', gap: 10 }}>
                              {variant.image?.url ? (
                                <div style={{ width: 32, height: 32, borderRadius: 6, overflow: 'hidden', border: '1px solid #e1e3e5', flexShrink: 0 }}>
                                  <img src={mapProductImage(variant.image.url, product)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                </div>
                              ) : (
                                <div style={{ width: 32, height: 32, borderRadius: 6, background: '#f6f6f7', border: '1px solid #e1e3e5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#8c9196', flexShrink: 0 }}>
                                  {i + 1}
                                </div>
                              )}
                              <span style={{ color: '#1a1a1a', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 200 }}>
                                {variant.title}
                              </span>
                            </td>
                            {product.options.map(opt => {
                              const val = variant.selectedOptions?.find(so => so.name === opt.name)?.value || '—';
                              return <td key={opt.name} style={{ padding: '10px 12px', color: '#6d7175' }}>{val}</td>;
                            })}
                            <td style={{ padding: '10px 12px', textAlign: 'right', color: '#1a1a1a', fontWeight: 500 }}>
                              €{variant.price.toFixed(2)}
                            </td>
                            <td style={{ padding: '10px 12px', color: '#6d7175' }}>
                              {variant.sku || '—'}
                            </td>
                            <td style={{ padding: '10px 20px', textAlign: 'center' }}>
                              <span style={{
                                display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                                background: variant.available ? '#1a7f37' : '#c9cccf',
                              }} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div style={{ padding: '30px 20px', textAlign: 'center', color: '#8c9196', fontSize: 14 }}>
                      Geen varianten
                    </div>
                  )}
                </div>
              </div>

              {/* SEO */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h2>Zoekmachine-vermelding</h2>
                </div>
                <div className="admin-card-body">
                  {/* Preview */}
                  <div style={{ marginBottom: 16, padding: 16, background: '#f6f6f7', borderRadius: 8 }}>
                    <div style={{ fontSize: 18, color: '#1a0dab', fontWeight: 400, marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {seoTitle || name || 'Paginatitel'}
                    </div>
                    <div style={{ fontSize: 13, color: '#006621', marginBottom: 4 }}>
                      {SITE.url.replace('https://', '')}/products/{handle}
                    </div>
                    <div style={{ fontSize: 13, color: '#545454', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {seoDescription || description?.slice(0, 160) || 'Voeg een meta-beschrijving toe.'}
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="admin-label">Paginatitel</label>
                    <input className="admin-input" value={seoTitle} onChange={e => setSeoTitle(e.target.value)} placeholder={name} />
                    <div style={{ fontSize: 12, color: '#8c9196', marginTop: 4 }}>
                      {(seoTitle || name).length}/70 tekens
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="admin-label">Meta-beschrijving</label>
                    <textarea className="admin-textarea" style={{ minHeight: 80 }} value={seoDescription} onChange={e => setSeoDescription(e.target.value)} placeholder="Voeg een meta-beschrijving toe..." />
                    <div style={{ fontSize: 12, color: '#8c9196', marginTop: 4 }}>
                      {seoDescription.length}/160 tekens
                    </div>
                  </div>
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label className="admin-label">URL-handle</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 0, border: '1px solid #c9cccf', borderRadius: 8, overflow: 'hidden' }}>
                      <span style={{ padding: '8px 12px', background: '#f6f6f7', fontSize: 14, color: '#6d7175', borderRight: '1px solid #c9cccf', whiteSpace: 'nowrap' }}>
                        /products/
                      </span>
                      <input
                        style={{ flex: 1, padding: '8px 12px', border: 'none', fontSize: 14, outline: 'none', color: '#1a1a1a', background: 'white' }}
                        value={handle}
                        onChange={e => setHandle(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ==================== RIGHT COLUMN ==================== */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

              {/* Status */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h2>Status</h2>
                </div>
                <div className="admin-card-body">
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 12px', background: product.stock > 0 ? '#e4f5e9' : '#fff5e6',
                    borderRadius: 8, fontSize: 13, fontWeight: 500,
                    color: product.stock > 0 ? '#1a7f37' : '#916a00',
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: product.stock > 0 ? '#1a7f37' : '#916a00' }} />
                    {product.stock > 0 ? 'Actief' : 'Concept'}
                  </div>
                </div>
              </div>

              {/* Product organization */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h2>Productorganisatie</h2>
                </div>
                <div className="admin-card-body">
                  <div className="field-group">
                    <label className="admin-label">Producttype</label>
                    <input className="admin-input" value={productType} onChange={e => setProductType(e.target.value)} placeholder="bijv. Bureaustoel" />
                  </div>
                  <div className="field-group">
                    <label className="admin-label">Leverancier</label>
                    <input className="admin-input" value={vendor} onChange={e => setVendor(e.target.value)} placeholder="bijv. Wasplek" />
                  </div>
                  <div className="field-group">
                    <label className="admin-label">Tags</label>
                    <input className="admin-input" value={tags} onChange={e => setTags(e.target.value)} placeholder="tag1, tag2, tag3" />
                    <div style={{ fontSize: 12, color: '#8c9196', marginTop: 4 }}>Gescheiden door komma&apos;s</div>
                  </div>
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label className="admin-label">Voorraad</label>
                    <input className="admin-input" type="number" value={stock} onChange={e => setStock(e.target.value)} />
                  </div>
                </div>
              </div>

              {/* Product info */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h2>Productinfo</h2>
                </div>
                <div className="admin-card-body" style={{ fontSize: 13 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f6f6f7' }}>
                    <span style={{ color: '#6d7175' }}>ID</span>
                    <span style={{ color: '#1a1a1a', fontFamily: 'monospace', fontSize: 12 }}>{product.id}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f6f6f7' }}>
                    <span style={{ color: '#6d7175' }}>Bron</span>
                    <span style={{ color: '#1a1a1a' }}>{product.source === 'shopify_import' ? '🛍️ Shopify' : '✏️ Handmatig'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f6f6f7' }}>
                    <span style={{ color: '#6d7175' }}>Varianten</span>
                    <span style={{ color: '#1a1a1a' }}>{product.variants.length}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f6f6f7' }}>
                    <span style={{ color: '#6d7175' }}>Afbeeldingen</span>
                    <span style={{ color: '#1a1a1a' }}>{product.images.length}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f6f6f7' }}>
                    <span style={{ color: '#6d7175' }}>Aangemaakt</span>
                    <span style={{ color: '#1a1a1a' }}>{new Date(product.createdAt).toLocaleDateString('nl-NL')}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                    <span style={{ color: '#6d7175' }}>Bijgewerkt</span>
                    <span style={{ color: '#1a1a1a' }}>{new Date(product.updatedAt).toLocaleDateString('nl-NL')}</span>
                  </div>
                </div>
              </div>

              {/* Add-ons */}
              {product.addOns && product.addOns.length > 0 && (
                <div className="admin-card">
                  <div className="admin-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h2>Add-ons</h2>
                    <span style={{ fontSize: 12, color: '#6d7175', background: '#f1f2f3', padding: '2px 8px', borderRadius: 6 }}>
                      {product.addOns.length}
                    </span>
                  </div>
                  <div>
                    {product.addOns.map(addon => (
                      <div key={addon.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px', borderBottom: '1px solid #f6f6f7' }}>
                        <div style={{ width: 32, height: 32, borderRadius: 6, overflow: 'hidden', border: '1px solid #e1e3e5', flexShrink: 0, background: '#f6f6f7' }}>
                          {addon.image ? (
                            <img src={addon.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>➕</div>
                          )}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{addon.name}</div>
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a', flexShrink: 0 }}>€{addon.price?.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}









