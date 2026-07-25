import { Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DarkModeToggle } from './DarkModeToggle';

export function TopBar() {
  return (
    <div className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            aria-label="Go to home page"
          >
            <Home className="w-5 h-5" />
            <span className="text-sm font-medium hidden sm:inline">Back to Shop</span>
          </Link>
          <DarkModeToggle />
        </div>
      </div>
    </div>
  );
}
