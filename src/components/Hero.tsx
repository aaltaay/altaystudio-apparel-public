import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Ticket, ArrowRight, Sparkles, X, Palette } from 'lucide-react';
import { LeadCaptureForm } from './LeadCaptureForm';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'framer-motion';

const ROUNDED_FONT = "'SF Pro Rounded', 'SF Pro Display', 'Nunito', -apple-system, system-ui, sans-serif";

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

/* ── Occasion Gallery Cards ── */
const OCCASION_CARDS = [
  {
    key: 'pets',
    to: '/pets',
    emoji: '🐾',
    title: 'For Your Pet',
    description: 'Their face, magically cut out and framed in a classic Polaroid print.',
    image: '/template_polaroid.png',
    accentText: 'text-indigo-500 dark:text-indigo-400',
    flagship: true,
  },
  {
    key: 'valentines',
    to: '/valentines',
    emoji: '💘',
    title: "For Valentine's",
    description: 'One photo, two matching tees.',
    image: '/template_wreath.png',
    accentText: 'text-rose-500 dark:text-rose-400',
    flagship: false,
  },
  {
    key: 'holiday',
    to: '/holiday',
    emoji: '🎄',
    title: 'For the Holidays',
    description: 'A vintage stamp of your favorite people.',
    image: '/template_stamp.png',
    accentText: 'text-amber-600 dark:text-amber-400',
    flagship: false,
  },
  {
    key: 'proud',
    to: '/gift?template=crest',
    emoji: '🏆',
    title: "For Someone You're Proud Of",
    description: 'A golden laurel crest for your champion.',
    image: '/template_crest.png',
    accentText: 'text-amber-500 dark:text-amber-300',
    flagship: false,
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, ease: 'easeOut' as const },
};

/* ── Main Hero ── */
export function Hero() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);

  const closePromoModal = () => {
    setIsPromoModalOpen(false);
    sessionStorage.setItem('altay_studio_free_shirt_dismissed', 'true');
  };

  // The header's "Free Shirt" button opens the claim modal on demand. The old
  // 5-second auto-popup is gone — the lead form now lives on the page itself.
  useEffect(() => {
    const handleOpenModal = () => {
      setIsPromoModalOpen(true);
    };
    window.addEventListener('open-free-shirt-modal', handleOpenModal);
    return () => {
      window.removeEventListener('open-free-shirt-modal', handleOpenModal);
    };
  }, []);

  return (
    <>
      <section
        className="relative min-h-[100dvh] overflow-hidden transition-colors duration-500"
      >
        {/* ── Background Video ── */}
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover z-0"
          style={{ opacity: isDark ? 0.25 : 0.4 }}
          src="/hero-background.mp4"
        />

        {/* ── Video Overlay: gradient from solid edges to transparent center ── */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse at center, rgba(10,14,26,0.3) 0%, rgba(10,14,26,0.85) 70%, rgba(10,14,26,0.95) 100%)'
              : 'radial-gradient(ellipse at center, rgba(240,242,248,0.2) 0%, rgba(240,242,248,0.75) 70%, rgba(240,242,248,0.92) 100%)',
          }}
        />

        {/* ── Decorative gradient blobs ── */}
        <div className="absolute inset-0 z-[2] pointer-events-none" aria-hidden="true">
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
          <div className={`absolute inset-0 ${isDark ? 'hero-grid-overlay' : 'hero-grid-overlay-light'}`} />
        </div>

        {/* Particles */}
        <Particles isDark={isDark} />

        {/* ── Content ── */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-32 pb-16">
          {/* Promise + CTA */}
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 animate-stagger-1">
            <div
              className={`relative inline-flex items-center gap-2 px-4 py-1.5 sm:py-2 rounded-full text-xs font-bold tracking-widest uppercase mb-5 sm:mb-7 overflow-hidden ${
                isDark
                  ? 'bg-[#1e293b]/60 text-blue-300 border border-slate-700/60'
                  : 'bg-white/60 text-indigo-655 border border-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Altay Studio · Demo City, ST</span>
              <div className="absolute inset-0 animate-shimmer-border rounded-full opacity-30" />
            </div>

            <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight mb-4 sm:mb-5 leading-[1.08]">
              <span className={`block ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Their face on a gift
              </span>
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500">
                they'll never forget.
              </span>
            </h1>

            <p className={`text-sm sm:text-lg md:text-xl max-w-xl mx-auto mb-8 ${isDark ? 'text-slate-400' : 'text-slate-655'}`}>
              Upload a photo, pick a style, and we'll shape it into a beautiful print on a premium shirt.
              Designed in minutes. Printed in Demo City.
            </p>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} className="inline-block w-full sm:w-auto">
              <Link
                to="/gift"
                className="group inline-flex w-full sm:w-auto items-center justify-center gap-2.5 px-9 py-4 rounded-2xl text-white text-base font-extrabold bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:shadow-xl hover:shadow-purple-500/25 shadow-lg shadow-purple-500/15 transition-all"
                style={{ fontFamily: ROUNDED_FONT }}
              >
                <Gift className="w-5 h-5" />
                <span>Create Your Gift</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>

            <div className="mt-4">
              <Link
                to="/order"
                className={`inline-flex items-center gap-1.5 text-xs font-bold transition-colors ${
                  isDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Need a fully custom design or bulk order? Open the studio</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* ── Occasion Gallery ── */}
          <div className="mb-12 sm:mb-16">
            <motion.p
              {...fadeUp}
              className={`text-center text-[11px] font-black uppercase tracking-widest mb-5 ${
                isDark ? 'text-slate-500' : 'text-slate-400'
              }`}
              style={{ fontFamily: ROUNDED_FONT }}
            >
              Who's it for?
            </motion.p>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {OCCASION_CARDS.map((card, idx) => (
                <motion.div
                  key={card.key}
                  {...fadeUp}
                  transition={{ ...fadeUp.transition, delay: idx * 0.08 }}
                  className={
                    card.flagship
                      ? 'col-span-2 lg:col-span-3'
                      : card.key === 'proud'
                        ? 'col-span-2 lg:col-span-1'
                        : 'col-span-1'
                  }
                >
                  <Link
                    to={card.to}
                    className={`group relative flex h-full overflow-hidden rounded-3xl border backdrop-blur-md shadow-lg transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                      isDark ? 'bg-slate-900/45 border-slate-800/70' : 'bg-white/60 border-slate-200'
                    } ${card.flagship ? 'flex-row items-stretch' : 'flex-col'}`}
                  >
                    {card.flagship && (
                      <span
                        className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wide bg-indigo-500 text-white shadow-md"
                        style={{ fontFamily: ROUNDED_FONT }}
                      >
                        Most popular
                      </span>
                    )}
                    <div
                      className={`relative overflow-hidden ${
                        card.flagship
                          ? 'w-2/5 sm:w-1/2 shrink-0'
                          : 'w-full aspect-[4/3]'
                      }`}
                    >
                      <img
                        src={card.image}
                        alt={card.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
                    </div>
                    <div className={`flex flex-col justify-center p-4 sm:p-5 ${card.flagship ? 'flex-1' : ''}`}>
                      <span className="text-xl sm:text-2xl mb-1.5">{card.emoji}</span>
                      <h3
                        className={`font-extrabold leading-tight mb-1 ${card.flagship ? 'text-lg sm:text-2xl' : 'text-sm sm:text-base'} ${
                          isDark ? 'text-white' : 'text-slate-900'
                        }`}
                        style={{ fontFamily: ROUNDED_FONT }}
                      >
                        {card.title}
                      </h3>
                      <p className={`text-[11px] sm:text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {card.description}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 mt-2.5 text-[11px] font-black ${card.accentText}`}
                        style={{ fontFamily: ROUNDED_FONT }}
                      >
                        <span>Start designing</span>
                        <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>

          {/* ── Lead Generator ── */}
          <motion.div
            {...fadeUp}
            className={`max-w-4xl mx-auto rounded-3xl border backdrop-blur-md shadow-xl overflow-hidden ${
              isDark ? 'bg-slate-900/55 border-slate-800' : 'bg-white/70 border-slate-200'
            }`}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 items-center">
              <div className="p-6 sm:p-8">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 ${
                    isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  <Ticket className="w-5 h-5 animate-gentle-pulse" />
                </div>
                <h2
                  className={`text-xl sm:text-2xl font-extrabold tracking-tight mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}
                  style={{ fontFamily: ROUNDED_FONT }}
                >
                  Just browsing? Leave with a free shirt.
                </h2>
                <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  Drop your email and we'll send you a one-time coupon for a free custom tee —
                  try us out before your next gift.
                </p>
              </div>
              <div className={`p-6 sm:p-8 ${isDark ? 'md:bg-slate-950/40' : 'md:bg-slate-50/60'}`}>
                <LeadCaptureForm />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Promo Modal (opened from the header's Free Shirt button) ── */}
      {isPromoModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
          onClick={closePromoModal}
        >
          <div
            className={`relative w-full max-w-md p-8 rounded-3xl border shadow-2xl transition-all duration-300 animate-scale-in ${
              isDark
                ? 'bg-[#0f172a] border-slate-800 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closePromoModal}
              className={`absolute top-4 right-4 p-2 rounded-xl border transition-colors ${
                isDark
                  ? 'border-slate-800 hover:bg-slate-900 text-slate-400 hover:text-white'
                  : 'border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900'
              }`}
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-6">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                  isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
                }`}
              >
                <Ticket className="w-6 h-6 animate-gentle-pulse" />
              </div>

              <h3 className="text-2xl font-extrabold tracking-tight mb-2">
                Claim Free Custom T-Shirt
              </h3>

              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Enter your email address below to receive your one-time free shirt coupon code.
              </p>
            </div>

            <LeadCaptureForm />
          </div>
        </div>
      )}
    </>
  );
}
