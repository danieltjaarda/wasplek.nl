export interface ProductVariantOptionValue {
  name: string;
  value: string;
}

export interface ProductImage {
  url: string;
  altText?: string;
}

export interface ProductVariant {
  id: string; // Shopify variant ID (gid)
  title: string;
  price: number;
  compareAtPrice?: number | null;
  available: boolean;
  availableForSale?: boolean; // Shopify property alias
  /** Aantal dat nog leverbaar is; alleen gevuld bij producten met getelde voorraad. */
  quantityAvailable?: number;
  selectedOptions?: ProductVariantOptionValue[];
  image?: ProductImage | null; // New structured image property
  imageUrl?: string; // Legacy property for backwards compatibility
  /** De foto's van deze uitvoering, als volgnummers in `images` van het product (alleen bij kasten). */
  fotos?: number[];
}

export interface ProductOption {
  name: string;
  values: string[];
}

export interface AddOnProduct {
  id: string;
  name: string;
  price: number;
  compareAtPrice?: number | null;
  image: string;
  rating: number;
  discount?: number | null;
  handle?: string;
  description?: string;
}

/** Gegevens van een wasmachinekast: serie, maten en kenmerken (zie src/data/kasten.json). */
export interface KastInfo {
  serie: 'Enkel' | 'Dubbel' | 'Stapel';
  model: string; // "2.0"
  /** De +-uitvoering heeft extra zijkasten. */
  plus: boolean;
  tagline: string;
  letOp?: string;
  beschrijving: string[];
  /** "135 x 200 cm (BxH)" */
  afmeting: string;
  breedte: string;
  hoogte: string;
  diepte: string;
  gewicht: string;
  draagvermogen: string;
  levertijd: string;
  kenmerken: string[];
}

export interface Product {
  id: string;
  handle?: string; // SEO-friendly slug from Shopify
  name: string;
  price: number;
  compareAtPrice?: number;
  description: string;
  image: string;
  images?: ProductImage[];
  videoUrl?: string;
  videoPoster?: string;
  tags?: string[]; // Shopify product tags for video mapping
  category: string;
  stock: number;
  rating: number;
  reviews: number;
  // Optional Shopify specifics for variants
  variantId?: string;
  options?: ProductOption[];
  variants?: ProductVariant[];
  isDeskOne?: boolean; // For showing extended product sections
  isSeatPro?: boolean; // For showing SeatPro extended sections
  addOns?: AddOnProduct[]; // Add-ons metafield data
  kast?: KastInfo; // Alleen bij wasmachinekasten
  /** Een los onderdeel uit de samensteller (zie src/lib/samensteller.ts). */
  onderdeel?: { code: string; sku?: string };
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ShippingInfo {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  zipCode: string;
  country: string;
}

export interface OrderSummary {
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
}


