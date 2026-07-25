import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, Menu, X, Paintbrush, Mail, Home, Gift } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useCart } from '../../context/CartContext';
import { useAnimation } from '../../context/AnimationContext';
import { DarkModeToggle } from '../DarkModeToggle';

function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="logo-gradient-store" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#logo-gradient-store)" />
      <text
        x="18" y="26"
        textAnchor="middle"
        fontSize="24"
        fontWeight="800"
        fill="#ffffff"
        fontFamily="'Nunito', Inter, Arial, sans-serif"
      >
        A
      </text>
    </svg>
  );
}

export function StoreHeader() {
  const location = useLocation();
  const { cart, openCart } = useCart();
  const { cartIconRef, isCartBumping } = useAnimation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showBadgePop, setShowBadgePop] = useState(false);
  const [prevTotalItems, setPrevTotalItems] = useState(0);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (totalItems > prevTotalItems && prevTotalItems > 0) {
      setShowBadgePop(true);
      const timer = setTimeout(() => setShowBadgePop(false), 300);
      return () => clearTimeout(timer);
    }
    setPrevTotalItems(totalItems);
  }, [totalItems, prevTotalItems]);

  const navLinks = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/store', label: 'Store', icon: ShoppingBag, hidden: true },
    { to: '/order', label: 'Custom Order', icon: Paintbrush },
    { to: '/gift', label: 'Send a Gift', icon: Gift },
    { to: '/contact', label: 'Contact', icon: Mail },
  ];

  const visibleNavLinks = navLinks.filter((link) => !link.hidden);

  const isActive = (path: string) => {
    if (path === '/store') {
      return location.pathname === '/store' || location.pathname.startsWith('/store/');
    }
    return location.pathname === path;
  };

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="group flex items-center gap-2" aria-label="Altay Studio Home">
            <div className="transition-transform duration-300 group-hover:scale-105">
              <LogoMark className="w-8 h-8 sm:w-9 sm:h-9" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[15px] sm:text-base font-black tracking-[0.06em] text-slate-900 dark:text-white">
                ALTAY
              </span>
              <span className="text-[9px] sm:text-[10px] font-bold tracking-[0.25em] text-indigo-600 dark:text-indigo-400">
                STUDIO
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {visibleNavLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  isActive(link.to)
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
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
                  className={`absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold rounded-full flex items-center justify-center transition-transform ${
                    showBadgePop ? 'scale-125' : 'scale-100'
                  }`}
                  style={{
                    transitionDuration: '200ms',
                    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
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
              {visibleNavLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                      isActive(link.to)
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {link.label}
                  </Link>
                );
              })}

              {/* Divider + More Links */}
              <div className="border-t border-slate-200/60 dark:border-slate-700/60 mt-2 pt-2">
                <p className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">More</p>
                {[
                  { to: '/customer-confidence', label: 'Customer Confidence' },
                  { to: '/size-guide', label: 'Size Guide' },
                  { to: '/returns', label: 'Refund & Returns' },
                  { to: '/privacy', label: 'Privacy Policy' },
                  { to: '/terms', label: 'Terms of Service' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-4 py-2 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
