import { createClient } from '@supabase/supabase-js';
import { calculateProgressiveDiscount } from './progressive-pricing';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ArtworkFileUpload {
  file?: File;
  preview: string;
  filename: string;
  placement: string;
  storagePath?: string;
  isUploading?: boolean;
  uploadError?: string;
}

export interface ArtworkFile {
  url?: string;
  preview?: string;
  filename: string;
  placement: 'front' | 'back' | 'left-sleeve' | 'right-sleeve' | 'pocket' | string;
  storagePath?: string;
}

export interface SizeQuantityItem {
  size: string;
  quantity: number;
  surcharge: number;
}

export interface ProductBreakdown {
  productId: string;
  productName: string;
  basePrice: number;
  imageUrl?: string;
  sizeQuantities: SizeQuantityItem[];
}

export type OrderType = 'custom' | 'store';

export interface CartItem {
  id: string;
  printType: string;
  printSurcharge: number;
  color: string;
  colorHex: string;
  colorAdjustment: number;
  notes?: string;
  artwork: ArtworkFile[];
  artworkFiles?: ArtworkFileUpload[];
  productBreakdown: ProductBreakdown[];
  productType: string;
  size: string;
  quantity: number;
  price: number;
  // Set/bundle discount (e.g. gift sets). The pricing engine applies
  // max(progressive volume discount, bundle discount) — never both.
  bundleDiscountPercent?: number;
  sizeQuantities?: SizeQuantityItem[];
  orderType?: OrderType;
  storeProductId?: string;
  storeProductSlug?: string;
  storeId?: string;
  storeSlug?: string;
  productImage?: string;
}

export type SizeQuantities = Record<string, number>;

export function formatSizeQuantities(sizeQuantities: SizeQuantities): string {
  return Object.entries(sizeQuantities)
    .filter(([, qty]) => qty > 0)
    .map(([size, qty]) => `${size}(${qty})`)
    .join(', ');
}

export function calculateTotalQuantity(sizeQuantities: SizeQuantities): number {
  return Object.values(sizeQuantities).reduce((sum, qty) => sum + qty, 0);
}

export function calculateWeightedSizeSurcharge(
  sizeQuantities: SizeQuantities,
  sizes: Size[]
): number {
  let totalSurcharge = 0;
  for (const [sizeName, qty] of Object.entries(sizeQuantities)) {
    if (qty > 0) {
      const size = sizes.find(s => s.name === sizeName);
      if (size) {
        totalSurcharge += size.surcharge * qty;
      }
    }
  }
  return totalSurcharge;
}

export function calculateCartItemTotal(item: CartItem): number {
  const isStoreItem = item.orderType === 'store';
  const isCustomPrinted = !isStoreItem && ((item.artwork && item.artwork.length > 0) || (item.artworkFiles && item.artworkFiles.length > 0));
  const totalQuantity = calculateCartItemQuantity(item);

  if (!item.productBreakdown || item.productBreakdown.length === 0) {
    const basePrice = item.price;
    const progressiveDiscount = isCustomPrinted ? calculateProgressiveDiscount(totalQuantity, basePrice) : 0;

    if (item.sizeQuantities && item.sizeQuantities.length > 0) {
      const totalSizeSurcharge = item.sizeQuantities.reduce((s, sq) => s + sq.surcharge * sq.quantity, 0);
      const avgSizeSurcharge = item.quantity > 0 ? totalSizeSurcharge / item.quantity : 0;
      const basePricePerItem = basePrice - avgSizeSurcharge - progressiveDiscount;
      return item.sizeQuantities.reduce((s, sq) => s + (basePricePerItem + sq.surcharge) * sq.quantity, 0);
    }
    return (basePrice - progressiveDiscount) * item.quantity;
  }

  let total = 0;
  for (const product of item.productBreakdown) {
    const productDiscount = isCustomPrinted ? calculateProgressiveDiscount(totalQuantity, product.basePrice) : 0;
    for (const sq of product.sizeQuantities) {
      if (sq.quantity > 0) {
        const unitPrice = product.basePrice + item.printSurcharge + item.colorAdjustment + sq.surcharge - productDiscount;
        total += unitPrice * sq.quantity;
      }
    }
  }
  return total;
}

export function calculateCartItemQuantity(item: CartItem): number {
  if (!item.productBreakdown || item.productBreakdown.length === 0) {
    return item.quantity;
  }
  return item.productBreakdown.reduce(
    (total, product) => total + product.sizeQuantities.reduce((sum, sq) => sum + sq.quantity, 0),
    0
  );
}

// Database types
export type Product = {
  id: string;
  name: string;
  description: string;
  base_price: number;
  image_url?: string;
  has_sizes: boolean;
  sort_order: number;
  created_at: string;
};

export type PrintType = {
  id: string;
  type: string;
  name: string;
  surcharge: number;
  placements: string[];
  image_url?: string;
  sort_order: number;
  created_at: string;
};

export type Color = {
  id: string;
  name: string;
  hex_code: string;
  price_adjustment: number;
  created_at: string;
};

export type Size = {
  id: string;
  name: string;
  surcharge: number;
  created_at: string;
};

export type ProductPrintImage = {
  id: string;
  product_id: string;
  print_type_id: string;
  image_url: string;
  created_at: string;
  updated_at: string;
};

export interface StoreProductSize {
  size: string;
  surcharge: number;
}

export type StoreProduct = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  description_text: string | null;
  material_info: string | null;
  base_price: number;
  images: string[];
  available_sizes: StoreProductSize[];
  is_active: boolean;
  sort_order: number;
  store_id: string | null;
  category: string | null;
  created_at: string;
  updated_at: string;
};

export type Store = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  primary_color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};