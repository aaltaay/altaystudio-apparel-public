import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function DarkModeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center justify-center w-9 h-9 rounded-full bg-slate-200/80 dark:bg-slate-700/80 hover:bg-slate-300 dark:hover:bg-slate-600 transition-all duration-300 hover:scale-110 active:scale-95"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      role="switch"
      aria-live="polite"
    >
      <div className="relative w-5 h-5">
        <Sun
          className={`absolute inset-0 w-5 h-5 text-amber-500 transition-all duration-300 ${
            isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
          }`}
          aria-hidden={isDark}
        />
        <Moon
          className={`absolute inset-0 w-5 h-5 text-slate-200 transition-all duration-300 translate-x-[1px] ${
            isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
          }`}
          aria-hidden={!isDark}
        />
      </div>
      <span className="sr-only">
        {isDark ? 'Currently in dark mode' : 'Currently in light mode'}
      </span>
    </button>
  );
}
