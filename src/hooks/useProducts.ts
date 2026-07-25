import { useState, useEffect } from 'react';
import { supabase, Product, Color, Size } from '../lib/supabase';
import { preloadImages } from '../components/OptimizedImage';

const CACHE_KEY = 'altay_products_cache_v4';
const CACHE_TTL = 5 * 60 * 1000;

interface CachedData {
  products: Product[];
  colors: Color[];
  sizes: Size[];
  timestamp: number;
}

function getCachedData(): CachedData | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    const data: CachedData = JSON.parse(cached);
    if (Date.now() - data.timestamp > CACHE_TTL) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function setCachedData(data: Omit<CachedData, 'timestamp'>) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...data, timestamp: Date.now() }));
  } catch (error) {
    console.warn('Failed to save to localStorage', error);
  }
}

export function useProducts() {
  const cached = getCachedData();
  const [products, setProducts] = useState<Product[]>(cached?.products || []);
  const [colors, setColors] = useState<Color[]>(cached?.colors || []);
  const [sizes, setSizes] = useState<Size[]>(cached?.sizes || []);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    async function fetchData() {
      try {
        const schema = (import.meta.env.VITE_DB_SCHEMA as string) || 'public';
        const db = supabase.schema(schema);
        const [productsRes, colorsRes, sizesRes] = await Promise.all([
          db.from('products').select('*').order('sort_order'),
          db.from('colors').select('*'),
          db.from('sizes').select('*').order('surcharge'),
        ]);

        const newProducts = productsRes.data || [];
        const newColors = colorsRes.data || [];
        const newSizes = sizesRes.data || [];

        setProducts(newProducts);
        setColors(newColors);
        setSizes(newSizes);

        setCachedData({
          products: newProducts,
          colors: newColors,
          sizes: newSizes,
        });

        const imageUrls: string[] = [];
        newProducts.forEach(p => p.image_url && imageUrls.push(p.image_url));
        preloadImages(imageUrls);
      } catch (error) {
        console.error('Error fetching product data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return { products, colors, sizes, loading };
}
