import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Package, Truck, Shield, Clock, ArrowRight } from 'lucide-react';
import { Store, StoreProduct } from '../../lib/supabase';
import { PartnerStoreHeader } from './PartnerStoreHeader';
import { trackViewContent } from '../../lib/analytics';

export function PartnerStorePage() {
  const { storeSlug } = useParams<{ storeSlug: string }>();
  const [store, setStore] = useState<Store | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStoreData() {
      if (!storeSlug) return;

      setLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/public-store?store=${storeSlug}`,
          {
            headers: {
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
          }
        );

        if (!response.ok) {
          if (response.status === 404) {
            setError('Store not found');
          } else {
            setError('Failed to load store');
          }
          setLoading(false);
          return;
        }

        const data = await response.json();
        setStore(data.store);
        setProducts(data.products || []);
        trackViewContent(data.store.name, 'partner_store_listing', data.store.id);
      } catch {
        setError('Failed to load store');
      } finally {
        setLoading(false);
      }
    }

    fetchStoreData();
  }, [storeSlug]);

  if (loading) {
    return (
      <>
        <PartnerStoreHeader store={null} />
        <div className="min-h-[60vh] flex items-center justify-center bg-slate-50 dark:bg-slate-900">
          <div className="w-10 h-10 border-3 border-blue-300/50 dark:border-slate-600 border-t-blue-600 dark:border-t-white rounded-full animate-spin" />
        </div>
      </>
    );
  }

  if (error || !store) {
    return (
      <>
        <PartnerStoreHeader store={null} />
        <div className="min-h-[60vh] flex items-center justify-center bg-slate-50 dark:bg-slate-900 px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
              {error || 'Store not found'}
            </h1>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:underline"
            >
              Go to Home
            </Link>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PartnerStoreHeader store={store} />
      <main className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors">
        <HeroBanner store={store} />

        <section className="max-w-6xl mx-auto px-4 py-16">
          {products.length === 0 ? (
            <EmptyState storeName={store.name} />
          ) : (
            <ProductGrid products={products} storeSlug={store.slug} />
          )}
        </section>
      </main>
    </>
  );
}

interface HeroBannerProps {
  store: Store;
}

function HeroBanner({ store }: HeroBannerProps) {
  return (
    <section className="relative overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${store.primary_color}15 0%, transparent 50%, ${store.primary_color}10 100%)`
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/50 dark:from-slate-900/50 to-transparent" />

      <div className="relative max-w-6xl mx-auto px-4 py-16 md:py-24">
        <div className="text-center">
          {store.logo_url && (
            <div className="w-24 h-24 mx-auto mb-6 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700">
              <img
                src={store.logo_url}
                alt={store.name}
                className="w-full h-full object-contain p-2"
              />
            </div>
          )}

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-slate-800 dark:text-white mb-4 tracking-tight">
            {store.name}
          </h1>

          {store.description && (
            <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed">
              {store.description}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8">
            <div className="flex items-center gap-2 text-slate-700 dark:text-white/80">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center border shadow-sm"
                style={{
                  backgroundColor: `${store.primary_color}15`,
                  borderColor: `${store.primary_color}30`
                }}
              >
                <Truck className="w-5 h-5" style={{ color: store.primary_color }} />
              </div>
              <span className="text-sm font-medium">Free shipping over $100</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 dark:text-white/80">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center border shadow-sm"
                style={{
                  backgroundColor: `${store.primary_color}15`,
                  borderColor: `${store.primary_color}30`
                }}
              >
                <Clock className="w-5 h-5" style={{ color: store.primary_color }} />
              </div>
              <span className="text-sm font-medium">Ships in 2-3 days</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700 dark:text-white/80">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center border shadow-sm"
                style={{
                  backgroundColor: `${store.primary_color}15`,
                  borderColor: `${store.primary_color}30`
                }}
              >
                <Shield className="w-5 h-5" style={{ color: store.primary_color }} />
              </div>
              <span className="text-sm font-medium">Quality guaranteed</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

interface ProductGridProps {
  products: StoreProduct[];
  storeSlug: string;
}

function ProductGrid({ products, storeSlug }: ProductGridProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 md:gap-10">
      {products.map((product) => (
        <CircularProductCard key={product.id} product={product} storeSlug={storeSlug} />
      ))}
    </div>
  );
}

interface ProductCardProps {
  product: StoreProduct;
  storeSlug: string;
}

function CircularProductCard({ product, storeSlug }: ProductCardProps) {
  const primaryImage = product.images?.[0];

  return (
    <Link
      to={`/${storeSlug}/${product.slug}`}
      className="group flex flex-col items-center text-center p-3 sm:p-4 rounded-2xl bg-white/60 dark:bg-slate-800/40 backdrop-blur-sm border border-white/50 dark:border-slate-700/50 hover:bg-white/80 dark:hover:bg-slate-800/60 hover:border-blue-200/50 dark:hover:border-slate-600 transition-all duration-300 hover:shadow-lg hover:shadow-blue-100/50 dark:hover:shadow-slate-900/50"
    >
      <div className="relative mb-3 sm:mb-4">
        <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 lg:w-36 lg:h-36 rounded-full overflow-hidden bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-700 dark:to-slate-800 border-4 border-white dark:border-slate-600 shadow-lg group-hover:shadow-xl group-hover:shadow-blue-200/30 dark:group-hover:shadow-slate-900/50 transition-all duration-300 group-hover:scale-105">
          {primaryImage ? (
            <img
              src={primaryImage}
              alt={product.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Package className="w-8 h-8 sm:w-10 sm:h-10 text-slate-300 dark:text-slate-500" />
            </div>
          )}
        </div>

        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-10 h-0.5 bg-gradient-to-r from-transparent via-blue-400 dark:via-slate-500 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </div>

      <h3 className="font-semibold text-slate-800 dark:text-white text-sm sm:text-base mb-1 group-hover:text-blue-700 dark:group-hover:text-slate-200 transition-colors line-clamp-2">
        {product.title}
      </h3>

      <span className="text-slate-600 dark:text-slate-400 font-medium text-sm">
        From ${product.base_price.toFixed(2)}
      </span>
    </Link>
  );
}

interface EmptyStateProps {
  storeName: string;
}

function EmptyState({ storeName }: EmptyStateProps) {
  return (
    <div className="text-center py-20">
      <div className="w-20 h-20 rounded-full bg-white/60 dark:bg-slate-800/60 backdrop-blur-sm border border-white/50 dark:border-slate-700/50 flex items-center justify-center mx-auto mb-6">
        <Package className="w-10 h-10 text-slate-400 dark:text-slate-500" />
      </div>
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-3">
        No products available
      </h2>
      <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-md mx-auto">
        {storeName} doesn't have any products listed yet. Check back soon!
      </p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 font-semibold rounded-full transition-colors"
      >
        Go to Home
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
