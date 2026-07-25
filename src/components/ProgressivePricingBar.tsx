import { Flame, Sparkles } from 'lucide-react';
import {
  getProgressPercentage,
  isMaxSavingsUnlocked,
  getNextMilestonePercent,
  calculateProgressiveDiscount,
  getDiscountPercent,
  PRICING_CONFIG,
} from '../lib/progressive-pricing';

interface ProgressivePricingBarProps {
  quantity: number;
  basePrice: number;
  minPrice?: number;
  maxPrice?: number;
  actualTotalSavings?: number;
}

export function ProgressivePricingBar({
  quantity,
  basePrice,
  minPrice,
  maxPrice,
  actualTotalSavings,
}: ProgressivePricingBarProps) {
  const progress = getProgressPercentage(quantity);
  const maxSavings = isMaxSavingsUnlocked(quantity);
  const nextMilestone = getNextMilestonePercent(quantity);
  const currentDiscountPercent = getDiscountPercent(quantity);

  const effectiveMinPrice = minPrice ?? basePrice;
  const effectiveMaxPrice = maxPrice ?? basePrice;
  const hasPriceRange = effectiveMinPrice !== effectiveMaxPrice;

  const minDiscount = calculateProgressiveDiscount(quantity, effectiveMinPrice);
  const maxDiscount = calculateProgressiveDiscount(quantity, effectiveMaxPrice);
  const minDiscountedPrice = effectiveMinPrice - minDiscount;
  const maxDiscountedPrice = effectiveMaxPrice - maxDiscount;

  const totalSavings = actualTotalSavings ?? (minDiscount * quantity);

  if (quantity === 0) return null;

  return (
    <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border border-emerald-200 dark:border-emerald-800/50 rounded-lg p-3 transition-all duration-300">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          {maxSavings ? (
            <div className="relative">
              <Flame
                className="w-4 h-4 text-orange-500 animate-bounce"
                style={{ animationDuration: '0.6s' }}
              />
              <Flame
                className="w-4 h-4 text-yellow-400 absolute top-0 left-0 animate-pulse opacity-60"
                style={{ animationDuration: '0.8s' }}
              />
            </div>
          ) : (
            <Sparkles className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
          )}
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {maxSavings ? 'Max Savings Unlocked!' : 'Volume Pricing'}
          </span>
          {currentDiscountPercent > 0 && (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap ${maxSavings ? 'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400'}`}>
              {Math.round(currentDiscountPercent)}% off
            </span>
          )}
        </div>
        <div className="flex flex-col items-end">
          {currentDiscountPercent > 0 && (
            <span className="text-[10px] text-slate-400 dark:text-slate-500 line-through leading-tight">
              {hasPriceRange
                ? `$${effectiveMinPrice.toFixed(0)}-$${effectiveMaxPrice.toFixed(0)}`
                : `$${effectiveMinPrice.toFixed(0)}`}
            </span>
          )}
          <span className={`text-sm font-bold leading-tight ${maxSavings ? 'text-orange-600 dark:text-orange-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {hasPriceRange
              ? `$${minDiscountedPrice.toFixed(2)}-$${maxDiscountedPrice.toFixed(2)}/item`
              : `$${minDiscountedPrice.toFixed(2)}/item`}
          </span>
        </div>
      </div>

      <div className="relative h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden mb-2">
        <div
          className={`absolute top-0 left-0 h-full transition-all duration-500 ease-out rounded-full ${
            maxSavings
              ? 'bg-gradient-to-r from-orange-400 via-amber-400 to-yellow-400'
              : 'bg-gradient-to-r from-emerald-400 to-teal-500'
          }`}
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Volume discount progress: ${progress.toFixed(0)}%`}
        />

        <div className="absolute top-0 left-0 w-full h-full flex justify-between items-center px-0.5">
          {[0, 25, 50, 75, 100].map((milestone, index) => (
            <div
              key={milestone}
              className={`w-1 h-1 rounded-full transition-all duration-300 ${
                progress >= milestone
                  ? 'bg-white/80'
                  : 'bg-slate-400/50 dark:bg-slate-500/50'
              } ${index === 0 || index === 4 ? 'opacity-0' : ''}`}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
          <span>0%</span>
          <span>5%</span>
          <span>10%</span>
          <span>15%</span>
          <span>20%</span>
        </div>

        {maxSavings ? (
          <p className="text-xs font-medium text-orange-600 dark:text-orange-400 flex items-center gap-1">
            <span className="animate-pulse">Saving ${totalSavings.toFixed(0)} total</span>
          </p>
        ) : nextMilestone ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium text-emerald-600 dark:text-emerald-400">
              +1 item
            </span>
            {' = '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {Math.round(nextMilestone.percent)}% off
            </span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
