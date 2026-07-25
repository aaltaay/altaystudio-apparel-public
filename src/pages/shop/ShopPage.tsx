import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import { supabase, StoreProduct } from '../../lib/supabase';
import { StoreHeader } from '../../components/store';
import { trackViewContent } from '../../lib/analytics';
import { motion } from 'framer-motion';
import { useTheme } from '../../context/ThemeContext';
import { useMemo } from 'react';

/* ── Floating Particles ── */
function Particles({ isDark }: { isDark: boolean }) {
  const particles = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 105}%`,
      size: 2 + Math.random() * 3,
      duration: 8 + Math.random() * 14,
      delay: Math.random() * 10,
      opacity: 0.15 + Math.random() * 0.35,
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: p.left,
            bottom: '-5%',
            width: p.size,
            height: p.size,
            background: isDark
              ? `rgba(147, 197, 253, ${p.opacity})`
              : `rgba(99, 102, 241, ${p.opacity * 0.6})`,
            animation: `particle-float ${p.duration}s linear ${p.delay}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

export function ShopPage() {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const { theme } = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('store_products')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (fetchError) {
        setError('Failed to load products');
        setLoading(false);
        return;
      }

      setProducts(data || []);
      trackViewContent('Store', 'store_listing');
      setLoading(false);
    }

    fetchProducts();
  }, []);

  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category).filter(Boolean));
    // Sort categories alphabetically but keep 'All' at the beginning
    const sortedCats = Array.from(cats).sort() as string[];
    return ['All', ...sortedCats];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return products;
    return products.filter(p => p.category === selectedCategory);
  }, [products, selectedCategory]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col">
        <StoreHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 relative ${isDark ? 'bg-[#0a0e1a] text-white' : 'bg-[#f0f2f8] text-slate-900'} selection:bg-blue-500 selection:text-white overflow-hidden`}>
      {/* ── Background Layers ── */}
      <div className="absolute inset-0 pointer-events-none z-0" aria-hidden="true">
        {/* Animated mesh gradient blobs */}
        <div
          className="absolute w-[70vw] h-[70vw] max-w-[800px] max-h-[800px] top-[-15%] right-[-10%] animate-mesh-morph"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse, rgba(99,102,241,0.18) 0%, rgba(59,130,246,0.08) 50%, transparent 70%)'
              : 'radial-gradient(ellipse, rgba(199,210,254,0.5) 0%, rgba(191,219,254,0.25) 50%, transparent 70%)',
          }}
        />
        <div
          className="absolute w-[55vw] h-[55vw] max-w-[650px] max-h-[650px] bottom-[-10%] left-[-5%] animate-mesh-morph"
          style={{
            animationDelay: '-5s',
            background: isDark
              ? 'radial-gradient(ellipse, rgba(139,92,246,0.12) 0%, rgba(99,102,241,0.06) 50%, transparent 70%)'
              : 'radial-gradient(ellipse, rgba(253,230,224,0.4) 0%, rgba(233,213,255,0.2) 50%, transparent 70%)',
          }}
        />
        <div
          className="absolute w-[45vw] h-[45vw] max-w-[550px] max-h-[550px] top-[30%] left-[40%] animate-mesh-morph"
          style={{
            animationDelay: '-10s',
            background: isDark
              ? 'radial-gradient(ellipse, rgba(59,130,246,0.1) 0%, rgba(139,92,246,0.05) 50%, transparent 70%)'
              : 'radial-gradient(ellipse, rgba(186,230,253,0.35) 0%, rgba(199,210,254,0.15) 50%, transparent 70%)',
          }}
        />

        {/* Grid overlay */}
        <div className={`absolute inset-0 ${isDark ? 'hero-grid-overlay' : 'hero-grid-overlay-light'}`} />
      </div>

      {/* Particles */}
      <div className="absolute inset-0 z-0">
        <Particles isDark={isDark} />
      </div>

      <div className="relative z-10">
        <StoreHeader />
        <main className="transition-colors">
          <HeroBanner isDark={isDark} />

          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
            {/* Category Selector */}
            {categories.length > 1 && (
              <div className="flex justify-center mb-16 overflow-x-auto pb-4 scrollbar-thin">
                <div className={`inline-flex gap-2 p-1.5 rounded-2xl backdrop-blur-xl border ${
                  isDark 
                    ? 'bg-slate-950/40 border-slate-800/80 shadow-2xl shadow-blue-950/20' 
                    : 'bg-white/60 border-slate-200 shadow-xl'
                }`}>
                  {categories.map((category) => {
                    const isActive = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`relative px-5 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl transition-all duration-300 whitespace-nowrap ${
                          isActive
                            ? (isDark ? 'text-white' : 'text-slate-900')
                            : (isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800')
                        }`}
                      >
                        {isActive && (
                          <motion.div
                            layoutId="activeCategory"
                            className={`absolute inset-0 rounded-xl z-0 ${
                              isDark 
                                ? 'bg-gradient-to-r from-blue-600/30 to-emerald-500/20 border border-blue-500/30 shadow-md shadow-blue-500/10' 
                                : 'bg-white border border-slate-200/80 shadow-md shadow-slate-200/50'
                            }`}
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          />
                        )}
                        <span className="relative z-10">{category}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error ? (
              <div className="text-center py-16">
                <p className="text-red-500 mb-4">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="hover:underline font-bold uppercase"
                >
                  Try again
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <EmptyState />
            ) : (
              <ProductGrid products={filteredProducts} />
            )}

            <CustomOrderCTA />
          </section>
        </main>
      </div>
    </div>
  );
}

function HeroBanner({ isDark }: { isDark: boolean }) {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 md:pt-48 md:pb-32">
      <div className="absolute inset-0 z-0">
         <img src="/higgsfield/streetwear.png" alt="Collection Background" className="w-full h-full object-cover opacity-10 mix-blend-luminosity" />
         <div className={`absolute inset-0 bg-gradient-to-b ${isDark ? 'from-[#0a0e1a]/80 via-transparent to-[#0a0e1a]' : 'from-[#f0f2f8]/80 via-transparent to-[#f0f2f8]'}`} />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-4 text-center">
        <motion.h1 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className={`text-5xl sm:text-7xl md:text-9xl font-black uppercase tracking-tighter mb-6 text-shadow-massive leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}
        >
          THE <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-emerald-400">COLLECTION</span>
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className={`text-xl md:text-3xl max-w-3xl mx-auto font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
        >
          Bold streetwear ready to ship. Make a statement without the wait.
        </motion.p>
      </div>
    </section>
  );
}

interface ProductGridProps {
  products: StoreProduct[];
}

function ProductGrid({ products }: ProductGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-8 md:gap-16">
      {products.map((product, index) => (
        <MassiveProductCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}

function MassiveProductCard({ product, index }: { product: StoreProduct; index: number }) {
  const primaryImage = product.images?.[0] || '/higgsfield/streetwear.png';

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6, delay: (index % 2) * 0.1 }}
    >
      <Link
        to={`/store/${product.slug}`}
        className="group relative flex flex-col w-full aspect-[4/5] overflow-hidden rounded-2xl sm:rounded-3xl bg-slate-900 border border-slate-800 transition-all duration-500 hover:shadow-2xl hover:shadow-blue-500/20"
      >
        <img
          src={primaryImage}
          alt={product.title}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-500" />
        
        <div className="absolute bottom-0 left-0 w-full p-4 sm:p-8 md:p-12 transform translate-y-2 sm:translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
          <h3 className="font-black text-white text-lg sm:text-3xl md:text-5xl mb-1 sm:mb-4 tracking-tighter uppercase leading-none line-clamp-2">
            {product.title}
          </h3>
          <p className="text-blue-400 font-bold text-sm sm:text-xl md:text-2xl mb-2 sm:mb-4">
            From ${product.base_price.toFixed(2)}
          </p>
          <div className="inline-flex items-center gap-1 sm:gap-2 text-white font-bold uppercase tracking-wider text-xs sm:text-sm border-b-2 border-transparent group-hover:border-white pb-1 transition-colors">
            View Details <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-2" />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-32">
      <div className="w-24 h-24 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto mb-8">
        <Package className="w-12 h-12 text-slate-500" />
      </div>
      <h2 className="text-3xl md:text-5xl font-black text-white mb-4 uppercase tracking-tight">
        Drop Incoming
      </h2>
      <p className="text-slate-400 text-lg md:text-xl mb-12 max-w-md mx-auto">
        We're currently preparing our next collection. Check back soon for exclusive new arrivals.
      </p>
      <Link
        to="/order"
        className="inline-flex items-center gap-2 px-8 py-4 bg-white hover:bg-slate-200 text-black font-extrabold uppercase tracking-wide rounded-xl transition-all hover:scale-105"
      >
        Create Custom Order
        <ArrowRight className="w-5 h-5" />
      </Link>
    </div>
  );
}

function CustomOrderCTA() {
  return (
    <div className="mt-32 relative overflow-hidden rounded-[2rem] border border-slate-800">
      <div className="absolute inset-0">
        <img src="/higgsfield/dark_mode.png" alt="Custom Design Background" className="w-full h-full object-cover opacity-30 mix-blend-luminosity" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
      </div>

      <div className="relative px-8 py-16 md:px-16 md:py-24 max-w-3xl">
        <motion.h2 
          initial={{ opacity: 0, x: -30 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="text-4xl md:text-6xl font-black text-white mb-6 uppercase tracking-tighter leading-none"
        >
          Your Vision, <br/><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Our Canvas</span>
        </motion.h2>
        <p className="text-slate-300 text-lg md:text-xl mb-10 max-w-xl font-medium">
          Upload your own designs and we'll print them on premium apparel.
          Perfect for brands, teams, or personal statements.
        </p>
        <Link
          to="/order"
          className="inline-flex items-center gap-3 px-8 py-5 bg-gradient-to-r from-blue-600 to-emerald-500 hover:from-blue-500 hover:to-emerald-400 text-white font-extrabold text-lg uppercase tracking-wider rounded-xl transition-all hover:scale-105 shadow-xl shadow-blue-500/20"
        >
          Start Custom Order
          <ArrowRight className="w-6 h-6" />
        </Link>
      </div>
    </div>
  );
}
