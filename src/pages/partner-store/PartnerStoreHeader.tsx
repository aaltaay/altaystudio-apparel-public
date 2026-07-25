import { Link, useLocation, useParams } from 'react-router-dom';
import { ShoppingBag, Menu, X, Home } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useCart } from '../../context/CartContext';
import { useAnimation } from '../../context/AnimationContext';
import { DarkModeToggle } from '../../components/DarkModeToggle';
import { Store } from '../../lib/supabase';

interface PartnerStoreHeaderProps {
  store: Store | null;
}

export function PartnerStoreHeader({ store }: PartnerStoreHeaderProps) {
  const location = useLocation();
  const { storeSlug } = useParams<{ storeSlug: string }>();
  const { cart, openCart } = useCart();
  const { cartIconRef, isCartBumping } = useAnimation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBadgePop, setShowBadgePop] = useState(false);
  const [prevTotalItems, setPrevTotalItems] = useState(0);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const primaryColor = store?.primary_color || '#2563eb';

  useEffect(() => {
    if (totalItems > prevTotalItems && prevTotalItems > 0) {
      setShowBadgePop(true);
      const timer = setTimeout(() => setShowBadgePop(false), 300);
      return () => clearTimeout(timer);
    }
    setPrevTotalItems(totalItems);
  }, [totalItems, prevTotalItems]);

  const navLinks = [
    { to: '/', label: 'Altay Studio', icon: Home },
    { to: `/${storeSlug}`, label: store?.name || 'Store', icon: ShoppingBag },
  ];

  const isActive = (path: string) => {
    if (path === `/${storeSlug}`) {
      return location.pathname === `/${storeSlug}` || location.pathname.startsWith(`/${storeSlug}/`);
    }
    return location.pathname === path;
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link
            to={`/${storeSlug}`}
            className="flex items-center gap-3"
          >
            {store?.logo_url && (
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex-shrink-0">
                <img
                  src={store.logo_url}
                  alt={store.name}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              {store?.name || 'Store'}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  isActive(link.to)
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
                style={isActive(link.to) ? { backgroundColor: primaryColor } : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <DarkModeToggle />

            <button
              ref={cartIconRef}
              onClick={openCart}
              className={`relative p-2.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-all ${
                isCartBumping ? 'scale-125' : 'scale-100'
              }`}
              style={{
                transitionDuration: isCartBumping ? '150ms' : '200ms',
                transitionTimingFunction: isCartBumping ? 'cubic-bezier(0.34, 1.56, 0.64, 1)' : 'ease-out',
              }}
              aria-label={`Shopping cart with ${totalItems} items`}
            >
              <ShoppingBag className="w-5 h-5" />
              {totalItems > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 text-white text-xs font-bold rounded-full flex items-center justify-center transition-transform`}
                  style={{
                    backgroundColor: primaryColor,
                    transitionDuration: '200ms',
                    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                    transform: showBadgePop ? 'scale(1.25)' : 'scale(1)',
                  }}
                >
                  {totalItems > 99 ? '99+' : totalItems}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden pb-4 border-t border-slate-200 dark:border-slate-700 mt-2 pt-4">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      isActive(link.to)
                        ? 'text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    style={isActive(link.to) ? { backgroundColor: primaryColor } : undefined}
                  >
                    <Icon className="w-5 h-5" />
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
