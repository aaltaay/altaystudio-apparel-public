import { CartItem } from './supabase';

export interface PriceBreakdown {
  basePrice: number;
  printSurcharge: number;
  colorAdjustment: number;
  sizeAurcharge: number;
  unitPrice: number;
}

export async function getCartItemPriceBreakdown(item: CartItem): Promise<PriceBreakdown | null> {
  const { supabase } = await import('./supabase');

  try {
    const schema = (import.meta.env.VITE_DB_SCHEMA as string) || 'public';
    const db = supabase.schema(schema);
    const [productsRes, colorsRes, sizesRes] = await Promise.all([
      db.from('products').select('name, base_price'),
      db.from('colors').select('name, price_adjustment'),
      db.from('sizes').select('name, surcharge'),
    ]);

    const product = productsRes.data?.find(p => p.name === item.productType);
    const color = colorsRes.data?.find(c => c.name === item.color);
    const size = sizesRes.data?.find(s => s.name === item.size);

    if (!product || !color || !size) {
      return null;
    }

    const basePrice = Number(product.base_price);
    const printSurcharge = 0;
    const colorAdjustment = Number(color.price_adjustment);
    const sizeSurcharge = Number(size.surcharge);
    const unitPrice = basePrice + printSurcharge + colorAdjustment + sizeSurcharge;

    return {
      basePrice,
      printSurcharge,
      colorAdjustment,
      sizeAurcharge: sizeSurcharge,
      unitPrice,
    };
  } catch (error) {
    console.error('Error calculating price breakdown:', error);
    return null;
  }
}
