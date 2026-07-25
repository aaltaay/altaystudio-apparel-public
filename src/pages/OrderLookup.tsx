import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, ArrowRight, Search, Sparkles } from 'lucide-react';
import { StoreHeader } from '../components/store';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'framer-motion';

export function OrderLookup() {
  const [orderRef, setOrderRef] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanRef = orderRef.trim().toUpperCase();
    if (!cleanRef) {
      setError('Please enter your order reference');
      return;
    }

    // Direct navigate to /order/:orderRef
    navigate(`/order/${cleanRef}`);
  };

  return (
    <div className={`min-h-screen transition-colors duration-500 relative ${isDark ? 'bg-[#0a0e1a] text-white' : 'bg-[#f0f2f8] text-slate-900'} overflow-hidden`}>
      {/* ── Background Layers ── */}
      <div className="absolute inset-0 pointer-events-none z-0" aria-hidden="true">
        <div
          className="absolute w-[60vw] h-[60vw] max-w-[700px] max-h-[700px] top-[-10%] right-[-10%] animate-mesh-morph"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse, rgba(99,102,241,0.15) 0%, rgba(59,130,246,0.06) 50%, transparent 70%)'
              : 'radial-gradient(ellipse, rgba(199,210,254,0.4) 0%, rgba(191,219,254,0.2) 50%, transparent 70%)',
          }}
        />
        <div className={`absolute inset-0 ${isDark ? 'hero-grid-overlay' : 'hero-grid-overlay-light'}`} />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <StoreHeader />
        
        <main className="flex-1 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className={`w-full max-w-lg p-8 sm:p-12 rounded-[2rem] border backdrop-blur-xl ${
              isDark 
                ? 'bg-slate-950/40 border-slate-800/80 shadow-2xl shadow-indigo-950/10' 
                : 'bg-white/70 border-slate-200 shadow-xl'
            }`}
          >
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
                <Truck className="w-8 h-8 text-white animate-pulse" />
              </div>
            </div>

            <h1 className="text-3xl font-black text-center uppercase tracking-tight mb-2 leading-none">
              Track Your Order
            </h1>
            <p className={`text-center text-sm mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Enter the order reference code from your email to check current progress and tracking number.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="order-ref" className="sr-only">
                  Order Reference
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className={`w-5 h-5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  </div>
                  <input
                    id="order-ref"
                    type="text"
                    value={orderRef}
                    onChange={(e) => setOrderRef(e.target.value)}
                    placeholder="e.g. ALTAY-6A3B9C"
                    className={`w-full pl-11 pr-4 py-3.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-mono text-center tracking-widest text-lg font-bold ${
                      isDark
                        ? 'bg-slate-900/60 border-slate-800 text-white placeholder:text-slate-600 focus:border-indigo-500'
                        : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500'
                    }`}
                  />
                </div>
                {error && (
                  <p className="text-red-500 text-xs mt-2 text-center font-medium">
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-extrabold text-sm uppercase tracking-wider transition-all hover:scale-[1.02] shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2"
              >
                Track Now
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-8 pt-8 border-t border-slate-200/50 dark:border-slate-800/50 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-semibold uppercase tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                Automatic Tracking
              </div>
              <p className={`text-xs mt-3 max-w-sm mx-auto leading-relaxed ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Shipping orders automatically generate a USPS tracking number once payment is confirmed.
              </p>
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
