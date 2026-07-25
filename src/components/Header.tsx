import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X, ArrowRight, MapPin } from 'lucide-react';
import { DarkModeToggle } from './DarkModeToggle';
import { useTheme } from '../context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';



/* ── Inline SVG Logo Mark ── */
function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="logo-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="10" fill="url(#logo-gradient)" />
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

interface NavLinkProps {
  to?: string;
  label: string;
  onClick?: () => void;
}

/* ── Animated Nav Link with underline ── */
function NavLink({ to, label, onClick }: NavLinkProps) {
  const content = (
    <>
      {label}
      {/* Animated underline */}
      <span
        className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full transition-all duration-300 origin-left scale-x-0 group-hover:scale-x-100 bg-white"
      />
    </>
  );

  if (onClick) {
    return (
      <button
        onClick={onClick}
        className="relative px-3 py-2 text-[13px] font-semibold uppercase tracking-[0.08em] transition-colors duration-200 group text-left text-white/60 hover:text-white"
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      to={to || '/'}
      className="relative px-3 py-2 text-[13px] font-semibold uppercase tracking-[0.08em] transition-colors duration-200 group text-white/60 hover:text-white"
    >
      {content}
    </Link>
  );
}

export function Header() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleFreeShirtClick = () => {
    setMobileOpen(false);
    window.dispatchEvent(new CustomEvent('open-free-shirt-modal'));
  };

  const navLinks = [
    { label: 'Store', to: '/store' },
    { label: 'Gift', to: '/gift' },
    { label: 'Track Order', to: '/track' },
    { label: 'Size Guide', to: '/size-guide' },
    { label: 'Free Shirt 🎁', onClick: handleFreeShirtClick },
    { label: 'Contact', to: '/contact' },
  ];



  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  return (
    <>
      {/* ── Announcement Ribbon ── */}
      <div
        className="fixed top-0 left-0 right-0 z-[51] h-8"
      >
        <div className="h-full flex items-center justify-center gap-2 text-[11px] sm:text-xs font-semibold tracking-wide bg-gradient-to-r from-indigo-500 via-blue-500 to-indigo-500 text-white">
          <MapPin className="w-3 h-3 opacity-70" />
          <span>Locally printed in Demo City, ST — Free shipping on orders $100+</span>
        </div>
      </div>

      {/* ── Main Header ── */}
      <header
        className="fixed left-0 right-0 z-50 transition-all duration-500 animate-navbar-slide top-8 bg-transparent border-b border-transparent"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[60px] sm:h-[64px]">

            {/* ── Brand ── */}
            <Link to="/" className="group flex items-center gap-2.5" aria-label="Altay Studio Home">
              <div className="transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-3deg]">
                <LogoMark className="w-9 h-9 sm:w-10 sm:h-10" />
              </div>
              <div className="flex flex-col leading-none">
                <span
                  className="text-[16px] sm:text-[18px] font-extrabold tracking-[0.06em] transition-colors duration-300 text-white"
                >
                  ALTAY
                </span>
                <span
                  className="text-[10px] sm:text-[11px] font-semibold tracking-[0.3em] uppercase transition-colors duration-300 text-white/50"
                >
                  STUDIO
                </span>
              </div>
            </Link>

            {/* ── Desktop Nav ── */}
            <nav className="hidden md:flex items-center gap-0.5" aria-label="Main navigation">
              {navLinks.map((link) => (
                <NavLink key={link.label} {...link} />
              ))}
            </nav>

            {/* ── Right Section ── */}
            <div className="flex items-center gap-2 sm:gap-3">
              <DarkModeToggle />

              {/* CTA with glow */}
              <Link
                to="/order"
                className="hidden sm:inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-bold transition-all duration-300 group bg-indigo-600 text-white hover:bg-indigo-500 shadow-[0_0_20px_rgba(79,70,229,0.25)] hover:shadow-[0_0_30px_rgba(79,70,229,0.45)] hover:scale-[1.04] active:scale-[0.97]"
              >
                <span>Start Order</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden relative w-10 h-10 flex items-center justify-center rounded-xl transition-all duration-200 text-white hover:bg-white/10"
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileOpen}
              >
                <div className="relative w-5 h-5">
                  <Menu className={`absolute inset-0 w-5 h-5 transition-all duration-300 ${mobileOpen ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`} />
                  <X className={`absolute inset-0 w-5 h-5 transition-all duration-300 ${mobileOpen ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`} />
                </div>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Full-Screen Mobile Menu ── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[100] md:hidden flex flex-col"
            role="dialog"
            aria-modal="true"
          >
            {/* Deep Blur Backdrop */}
            <div 
              className={`absolute inset-0 backdrop-blur-3xl transition-colors duration-500 ${
                isDark ? 'bg-[#0a0e1a]/90' : 'bg-white/85'
              }`} 
              onClick={() => setMobileOpen(false)} 
            />

            {/* Ambient Animated Gradients */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
              <motion.div 
                animate={{ scale: [1, 1.1, 1], rotate: [0, 90, 0] }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className={`absolute -top-[20%] -right-[10%] w-[70vw] h-[70vw] rounded-full blur-3xl opacity-40 ${
                  isDark ? 'bg-indigo-600/30' : 'bg-indigo-300/40'
                }`}
              />
              <motion.div 
                animate={{ scale: [1, 1.2, 1], rotate: [0, -90, 0] }}
                transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
                className={`absolute -bottom-[10%] -left-[10%] w-[60vw] h-[60vw] rounded-full blur-3xl opacity-40 ${
                  isDark ? 'bg-purple-600/20' : 'bg-purple-300/40'
                }`}
              />
            </div>

            {/* Header Controls (Close & Theme) */}
            <div className="relative z-10 flex items-center justify-between px-6 pt-12">
              <LogoMark className="w-10 h-10" />
              <div className="flex items-center gap-4">
                <DarkModeToggle />
                <button
                  onClick={() => setMobileOpen(false)}
                  className={`p-2.5 rounded-full backdrop-blur-md transition-all active:scale-95 ${
                    isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-black/5 text-slate-900 hover:bg-black/10'
                  }`}
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Main Navigation Content */}
            <nav className="relative z-10 flex-1 flex flex-col justify-center px-8" aria-label="Mobile navigation">
              <motion.ul
                initial="closed"
                animate="open"
                exit="closed"
                variants={{
                  open: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
                  closed: { transition: { staggerChildren: 0.05, staggerDirection: -1 } }
                }}
                className="flex flex-col gap-6"
              >
                {navLinks.map((link) => (
                  <motion.li
                    key={link.label}
                    variants={{
                      open: { y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' },
                      closed: { y: 20, opacity: 0, scale: 0.95, filter: 'blur(4px)' }
                    }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {link.onClick ? (
                      <button
                        onClick={link.onClick}
                        className={`w-full text-left text-[34px] font-extrabold tracking-tight transition-colors ${
                          isDark ? 'text-slate-300 hover:text-white' : 'text-slate-800 hover:text-indigo-600'
                        }`}
                      >
                        {link.label}
                      </button>
                    ) : (
                      <Link
                        to={link.to!}
                        onClick={() => setMobileOpen(false)}
                        className={`block w-full text-left text-[34px] font-extrabold tracking-tight transition-colors ${
                          isDark ? 'text-slate-300 hover:text-white' : 'text-slate-800 hover:text-indigo-600'
                        }`}
                      >
                        {link.label}
                      </Link>
                    )}
                  </motion.li>
                ))}
              </motion.ul>

              {/* Action Button */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                transition={{ delay: 0.4, duration: 0.4 }}
                className="mt-12"
              >
                <Link
                  to="/order"
                  onClick={() => setMobileOpen(false)}
                  className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-indigo-600 px-8 py-4 text-lg font-bold text-white transition-all hover:bg-indigo-500 shadow-[0_8px_30px_rgb(79,70,229,0.3)] hover:shadow-[0_8px_30px_rgb(79,70,229,0.5)] active:scale-[0.98]"
                >
                  <span>Start Order</span>
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>

              {/* Secondary Links Footer */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.5, duration: 0.4 }}
                className="mt-12 pt-8 border-t flex flex-wrap justify-start gap-x-6 gap-y-4"
                style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }}
              >
                {[
                  { to: '/customer-confidence', label: 'Customer Confidence' },
                  { to: '/returns', label: 'Refund & Returns' },
                  { to: '/privacy', label: 'Privacy' },
                  { to: '/terms', label: 'Terms' },
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className={`text-sm font-semibold transition-colors ${
                      isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
              </motion.div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
