import { Truck, CheckCircle, MapPin } from 'lucide-react';
import { SHIPPING_CONFIG, DeliveryMethod } from '../context/CartContext';

interface FreeShippingProgressProps {
  subtotal: number;
  deliveryMethod?: DeliveryMethod;
}

export function FreeShippingProgress({ subtotal, deliveryMethod }: FreeShippingProgressProps) {
  if (deliveryMethod === 'pickup') {
    return (
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 mb-4 transition-colors duration-300">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
          <span className="text-sm font-semibold text-green-700 dark:text-green-300">
            Local Pickup Selected - Free!
          </span>
        </div>
      </div>
    );
  }

  const threshold = SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD;
  const progress = Math.min((subtotal / threshold) * 100, 100);
  const remaining = Math.max(threshold - subtotal, 0);
  const hasEarnedFreeShipping = subtotal >= threshold;

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4 transition-colors duration-300">
      <div className="flex items-center gap-2 mb-2">
        {hasEarnedFreeShipping ? (
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" aria-hidden="true" />
        ) : (
          <Truck className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
        )}
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Free Shipping Progress:
        </span>
      </div>

      <div className="relative h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-2">
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-indigo-600 dark:from-blue-400 dark:to-indigo-500 transition-all duration-500 ease-out rounded-full"
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Free shipping progress: ${progress.toFixed(0)}%`}
        />
      </div>

      {hasEarnedFreeShipping ? (
        <p className="text-sm font-medium text-green-600 dark:text-green-400 flex items-center gap-1">
          <span>✓</span>
          <span>You've earned FREE shipping!</span>
        </p>
      ) : (
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Add <span className="font-semibold text-blue-600 dark:text-blue-400">${remaining.toFixed(2)}</span> more for FREE shipping!
        </p>
      )}
    </div>
  );
}
