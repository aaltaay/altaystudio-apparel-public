import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, Wand2, PackageCheck, ArrowRight, Check, Sparkles } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { StoreHeader } from '../../components/store';
import { OccasionConfig } from './occasions';

const ROUNDED_FONT = "'SF Pro Rounded', 'SF Pro Display', 'Nunito', -apple-system, system-ui, sans-serif";

const STEP_ICONS = [Upload, Wand2, PackageCheck];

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

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.55, ease: 'easeOut' as const },
};

export function OccasionLanding({ config }: { config: OccasionConfig }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const t = config.theme;
  const studioLink = `/gift?template=${config.templateId}`;

  return (
    <div
      className={`min-h-screen relative overflow-hidden transition-colors duration-500 ${
        isDark ? 'bg-[#0a0e1a] text-white' : 'bg-[#f0f2f8] text-slate-900'
      }`}
    >
      <StoreHeader />

      {/* ── Background Video ── */}
      {config.videoSrc && (
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover z-0"
          style={{ opacity: isDark ? 0.2 : 0.35 }}
          src={config.videoSrc}
        />
      )}

      {/* ── Video Overlay ── */}
      <div
        className="absolute inset-0 z-[1] pointer-events-none"
        style={{
          background: isDark
            ? `radial-gradient(ellipse at center, rgba(10,14,26,0.3) 0%, rgba(10,14,26,0.85) 65%, rgba(10,14,26,0.95) 100%)`
            : `radial-gradient(ellipse at center, rgba(240,242,248,0.2) 0%, rgba(240,242,248,0.7) 65%, rgba(240,242,248,0.92) 100%)`,
        }}
      />

      {/* ── Decorative gradient blobs ── */}
      <div className="absolute inset-0 pointer-events-none z-[2]" aria-hidden="true">
        <div
          className="absolute w-[70vw] h-[70vw] max-w-[800px] max-h-[800px] top-[-15%] right-[-10%] animate-mesh-morph"
          style={{
            background: `radial-gradient(ellipse, ${isDark ? t.blobDark1 : t.blobLight1} 0%, transparent 70%)`,
          }}
        />
        <div
          className="absolute w-[55vw] h-[55vw] max-w-[650px] max-h-[650px] bottom-[-10%] left-[-5%] animate-mesh-morph"
          style={{
            animationDelay: '-5s',
            background: `radial-gradient(ellipse, ${isDark ? t.blobDark2 : t.blobLight2} 0%, transparent 70%)`,
          }}
        />
        <div className={`absolute inset-0 ${isDark ? 'hero-grid-overlay' : 'hero-grid-overlay-light'}`} />
      </div>
      <Particles isDark={isDark} />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── Hero ── */}
        <section className="pt-10 sm:pt-16 pb-14 sm:pb-20 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="text-center lg:text-left"
          >
            <div
              className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-5 ${t.badgeClasses}`}
              style={{ fontFamily: ROUNDED_FONT }}
            >
              <span>{config.emoji}</span>
              <span>{config.badgeLabel}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] mb-4">
              <span className="block">{config.headlineTop}</span>
              <span className={`block text-transparent bg-clip-text bg-gradient-to-r ${t.headlineGradient}`}>
                {config.headlineAccent}
              </span>
            </h1>

            <p className={`text-base sm:text-lg max-w-xl mx-auto lg:mx-0 mb-7 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {config.subheadline}
            </p>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} className="inline-block w-full sm:w-auto">
              <Link
                to={studioLink}
                className={`group inline-flex w-full sm:w-auto items-center justify-center gap-2.5 px-8 py-4 rounded-2xl text-white text-base font-extrabold shadow-lg ${t.ctaShadow} ${t.ctaGradient} transition-all`}
                style={{ fontFamily: ROUNDED_FONT }}
              >
                <span>{config.ctaLabel}</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>

            <div className="flex flex-wrap justify-center lg:justify-start gap-2 mt-6">
              {config.trustChips.map((chip) => (
                <span
                  key={chip}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold backdrop-blur-md ${
                    isDark
                      ? 'bg-slate-900/50 border border-slate-800 text-slate-300'
                      : 'bg-white/60 border border-slate-200 text-slate-600'
                  }`}
                >
                  <Check className={`w-3 h-3 ${t.accentText}`} strokeWidth={3} />
                  {chip}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Hero visual: the template, floating */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.15 }}
            className="relative flex items-center justify-center"
          >
            <div
              className="absolute w-[80%] aspect-square rounded-full blur-3xl"
              style={{ background: `radial-gradient(circle, ${t.glow} 0%, transparent 65%)` }}
              aria-hidden="true"
            />
            <motion.div
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className={`relative w-full max-w-sm rotate-2 rounded-3xl border backdrop-blur-md shadow-2xl overflow-hidden p-4 ${
                isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white/70 border-slate-200'
              }`}
            >
              <img
                src={config.templateImage}
                alt={config.templateAlt}
                className="w-full aspect-square object-cover rounded-2xl"
              />
              <div
                className={`mt-3 flex items-center gap-2 px-3 py-2 rounded-xl text-[11px] font-bold ${
                  isDark ? 'bg-slate-950/60 text-slate-300' : 'bg-slate-50 text-slate-600'
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 shrink-0 ${t.accentText}`} />
                <span>{config.heroHint}</span>
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* ── How It Works ── */}
        <section className="pb-14 sm:pb-20">
          <motion.h2
            {...fadeUp}
            className="text-2xl sm:text-3xl font-extrabold tracking-tight text-center mb-8 sm:mb-10"
            style={{ fontFamily: ROUNDED_FONT }}
          >
            How it works
          </motion.h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {config.steps.map((step, idx) => {
              const Icon = STEP_ICONS[idx] || Sparkles;
              return (
                <motion.div
                  key={step.title}
                  {...fadeUp}
                  transition={{ ...fadeUp.transition, delay: idx * 0.1 }}
                  className={`p-6 rounded-3xl border backdrop-blur-md shadow-lg ${
                    isDark ? 'bg-slate-900/40 border-slate-800/80' : 'bg-white/70 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${t.stepIconClasses}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-[11px] font-black uppercase tracking-widest ${isDark ? 'text-slate-500' : 'text-slate-400'}`}
                      style={{ fontFamily: ROUNDED_FONT }}
                    >
                      Step {idx + 1}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold mb-1.5" style={{ fontFamily: ROUNDED_FONT }}>
                    {step.title}
                  </h3>
                  <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ── Bundle Pitch ── */}
        <section className="pb-14 sm:pb-20">
          <motion.div
            {...fadeUp}
            className={`relative rounded-3xl border backdrop-blur-md shadow-xl overflow-hidden p-6 sm:p-10 ${
              isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-white/75 border-slate-200'
            }`}
          >
            <div
              className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none"
              style={{ background: `radial-gradient(circle, ${t.glow} 0%, transparent 65%)` }}
              aria-hidden="true"
            />
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-3xl">{config.bundleEmoji}</span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ fontFamily: ROUNDED_FONT }}>
                    {config.bundleName}
                  </h2>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${t.savingsBadgeClasses}`}
                  >
                    {config.bundleSavings}
                  </span>
                </div>
                <p className={`text-sm sm:text-base mb-4 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {config.bundleDesc}
                </p>
                <ul className="space-y-2">
                  {config.bundleItems.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm font-semibold">
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${t.stepIconClasses}`}>
                        <Check className="w-3 h-3" strokeWidth={3.5} />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="sm:text-center">
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
                  <Link
                    to={studioLink}
                    className={`group inline-flex w-full sm:w-auto items-center justify-center gap-2 px-7 py-3.5 rounded-2xl text-white text-sm font-extrabold shadow-lg ${t.ctaShadow} ${t.ctaGradient} transition-all`}
                    style={{ fontFamily: ROUNDED_FONT }}
                  >
                    <span>Build the set</span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </motion.div>
                <p className={`text-[11px] mt-2.5 font-semibold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                  Set discounts apply automatically
                </p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ── Final CTA ── */}
        <section className="pb-16 sm:pb-24 text-center">
          <motion.div {...fadeUp}>
            <h2
              className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3"
              style={{ fontFamily: ROUNDED_FONT }}
            >
              {config.finalHeadline}
            </h2>
            <p className={`text-sm sm:text-base mb-7 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {config.finalSub}
            </p>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} className="inline-block w-full sm:w-auto">
              <Link
                to={studioLink}
                className={`group inline-flex w-full sm:w-auto items-center justify-center gap-2.5 px-9 py-4 rounded-2xl text-white text-base font-extrabold shadow-xl ${t.ctaShadow} ${t.ctaGradient} transition-all`}
                style={{ fontFamily: ROUNDED_FONT }}
              >
                <span>{config.ctaLabel}</span>
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>
          </motion.div>
        </section>

      </main>
    </div>
  );
}
