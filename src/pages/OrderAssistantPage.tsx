import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { OrderAssistant } from '../components/OrderAssistant';

export function OrderAssistantPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col">
      <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Back to Shop</span>
          </Link>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Order Assistant</h1>
          </div>
          <div className="w-24" />
        </div>
      </header>

      <main className="flex-1 flex flex-col max-w-3xl mx-auto w-full">
        <div className="flex-1 bg-white dark:bg-slate-900 md:my-6 md:mx-4 md:rounded-2xl md:shadow-lg md:border md:border-slate-200 md:dark:border-slate-700 overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-blue-50 to-sky-50 dark:from-slate-800 dark:to-slate-800">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tell me what you need - describe your order or answer a few quick questions.
              I'll help you configure everything and get you checked out fast.
            </p>
          </div>

          <OrderAssistant className="flex-1" />
        </div>
      </main>

      <footer className="bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 px-4 py-3 md:hidden">
        <p className="text-xs text-center text-slate-500 dark:text-slate-400">
          Altay Studio - Custom Printing in Demo City, ST
        </p>
      </footer>
    </div>
  );
}
