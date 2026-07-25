import { useState, useEffect } from 'react';
import { Configurator } from '../components/Configurator';
import { useTheme } from '../context/ThemeContext';
import { StoreHeader } from '../components/store';

function PageBackground({ isDesktop }: { isDesktop: boolean }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      {/* Background — desktop gets a flat warm tan, mobile gets fun purple blobs */}
      {isDesktop ? (
        <div className="absolute inset-0 bg-[#f6f3eb] dark:bg-slate-950 transition-colors duration-500" />
      ) : (
        <>
          <div className={`absolute inset-0 transition-colors duration-500 ${isDark ? 'bg-[#1a1035]' : 'bg-[#F8F4FF]'}`} />

          {/* Organic blob shapes (mobile only) */}
          <div className={`absolute -top-20 -left-20 w-72 h-72 rounded-full blur-3xl ${isDark ? 'bg-purple-900/30' : 'bg-purple-200/60'}`} />
          <div className={`absolute top-1/3 -right-16 w-56 h-56 rounded-full blur-3xl ${isDark ? 'bg-pink-900/20' : 'bg-pink-200/50'}`} />
          <div className={`absolute bottom-20 -left-10 w-48 h-48 rounded-full blur-3xl ${isDark ? 'bg-indigo-900/25' : 'bg-indigo-100/60'}`} />
          <div className={`absolute -bottom-10 right-10 w-64 h-64 rounded-full blur-3xl ${isDark ? 'bg-orange-900/15' : 'bg-orange-100/50'}`} />
          <div className={`absolute top-1/2 left-1/3 w-40 h-40 rounded-full blur-3xl ${isDark ? 'bg-cyan-900/15' : 'bg-cyan-100/40'}`} />

          {/* Scattered decorative elements */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {/* Sparkle stars */}
            <span className={`absolute top-[15%] left-[8%] text-xl animate-pulse ${isDark ? 'text-yellow-400/40' : 'text-yellow-400/60'}`}>✦</span>
            <span className={`absolute top-[25%] right-[12%] text-sm animate-pulse delay-300 ${isDark ? 'text-purple-400/40' : 'text-purple-400/70'}`}>✦</span>
            <span className={`absolute bottom-[35%] left-[15%] text-lg ${isDark ? 'text-pink-400/30' : 'text-pink-400/50'}`}>✦</span>
            <span className={`absolute top-[60%] right-[8%] text-xs animate-pulse delay-700 ${isDark ? 'text-orange-400/30' : 'text-orange-400/60'}`}>+</span>

            {/* Zigzag wave decoration */}
            <svg className={`absolute bottom-[45%] left-[5%] w-8 h-8 ${isDark ? 'text-purple-400/20' : 'text-purple-400/40'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M2 12c2-4 4 4 6 0s4-4 6 0 4 4 6 0" />
            </svg>

            {/* Dots cluster */}
            <div className={`absolute top-[40%] right-[5%] grid grid-cols-3 gap-1.5 ${isDark ? 'opacity-20' : 'opacity-30'}`}>
              <div className="w-1.5 h-1.5 rounded-full bg-pink-400" />
              <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
              <div className="w-1.5 h-1.5 rounded-full bg-pink-400" />
              <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
              <div className="w-1.5 h-1.5 rounded-full bg-pink-400" />
              <div className="w-1.5 h-1.5 rounded-full bg-purple-400" />
            </div>
          </div>
        </>
      )}

      {/* Blueprint Grid Overlay (both layouts) */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDE2YzAtNi42MjcgNS4zNzMtMTIgMTItMTJzMTIgNS4zNzMgMTIgMTItNS4zNzMgMTItMTIgMTItMTItNS4zNzMtMTItMTJ6bTAgNDBjMC02LjYyNyA1LjM3My0xMiAxMi0xMnMxMiA1LjM3MyAxMiAxMi01LjM3MyAxMi0xMiAxMi0xMi01LjM3My0xMi0xMnpNMCAxNmMwLTYuNjI3IDUuMzczLTEyIDEyLTEyczEyIDUuMzczIDEyIDEyLTUuMzczIDEyLTEyIDEyUzAgMjIuNjI3IDAgMTZ6bTAgNDBjMC02LjYyNyA1LjM3My0xMiAxMi0xMnMxMiA1LjM3MyAxMiAxMi01LjM3MyAxMi0xMiAxMi0xMi01LjM3My0xMi0xMnoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-50 dark:opacity-40" />
    </div>
  );
}

export function OrderPage() {
  // Auto-detect layout mode based on viewport width
  const [layoutMode, setLayoutMode] = useState<'mobile' | 'desktop'>(() => {
    return window.innerWidth >= 1024 ? 'desktop' : 'mobile';
  });

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setLayoutMode('mobile');
      } else {
        setLayoutMode('desktop');
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  const isDesktop = layoutMode === 'desktop';

  return (
    <div className="h-[100dvh] lg:h-screen flex flex-col overflow-hidden">
      <StoreHeader />
      <PageBackground isDesktop={isDesktop} />

      <main
        id="main-content"
        className="flex-1 relative overflow-hidden flex flex-col min-h-0 p-2"
      >
        <div
          className={`${
            isDesktop ? 'max-w-7xl' : 'max-w-xl'
          } w-full mx-auto flex-1 flex flex-col justify-center min-h-0`}
        >
          <Configurator layoutMode={layoutMode} setLayoutMode={setLayoutMode} />
        </div>
      </main>
    </div>
  );
}
