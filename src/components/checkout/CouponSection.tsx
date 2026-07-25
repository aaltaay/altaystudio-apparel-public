import { useState } from 'react';
import { Tag, Check, Loader2 } from 'lucide-react';

interface CouponSectionProps {
  appliedCoupon: string | null;
  couponDiscountType: 'free' | 'percent' | null;
  couponDiscountPercent: number | null;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  removeCoupon: () => void;
  variant?: 'drawer' | 'page';
}

export function CouponSection({
  appliedCoupon,
  couponDiscountType,
  couponDiscountPercent,
  applyCoupon,
  removeCoupon,
  variant = 'drawer'
}: CouponSectionProps) {
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  const hasFreeCoupon = couponDiscountType === 'free';

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;

    setCouponLoading(true);
    setCouponError(null);

    const result = await applyCoupon(couponInput.trim());

    setCouponLoading(false);

    if (result.success) {
      setCouponInput('');
    } else {
      setCouponError(result.message);
    }
  };

  if (variant === 'page') {
    return (
      <div
        className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl"
        data-ai-section="coupon"
        data-ai-coupon-applied={appliedCoupon || 'none'}
      >
        <label
          htmlFor="coupon-code-input"
          className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-2"
        >
          <Tag className="w-4 h-4" />
          Coupon Code
        </label>

        {appliedCoupon ? (
          <div
            className="flex items-center justify-between p-3 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 rounded-lg"
            data-ai-state="coupon-applied"
          >
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center">
                <Check className="w-4 h-4 text-white" />
              </div>
              <div>
                <span className="font-semibold text-emerald-800 dark:text-emerald-200 text-sm">{appliedCoupon}</span>
                <span className="ml-2 text-xs bg-emerald-500 text-white px-2 py-0.5 rounded-full font-medium">
                  {hasFreeCoupon ? '100% OFF' : `${couponDiscountPercent}% off 1 item`}
                </span>
              </div>
            </div>
            <button
              onClick={removeCoupon}
              className="text-xs text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100 font-medium"
              data-ai-action="remove-coupon"
              aria-label="Remove coupon"
            >
              Remove
            </button>
          </div>
        ) : (
          <div data-ai-state="coupon-not-applied">
            <div className="flex gap-2">
              <input
                type="text"
                id="coupon-code-input"
                name="coupon_code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
                placeholder="Enter coupon code"
                className="flex-1 px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                aria-label="Enter your coupon code"
                data-ai-input="coupon-code"
                autoComplete="off"
              />
              <button
                onClick={handleApplyCoupon}
                disabled={couponLoading || !couponInput.trim()}
                className="px-4 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-medium rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                data-ai-action="apply-coupon"
                aria-label="Apply coupon code"
              >
                {couponLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Apply'
                )}
              </button>
            </div>
            {couponError && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-2" role="alert" data-ai-error="coupon">
                {couponError}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-ai-section="coupon"
      data-ai-coupon-applied={appliedCoupon || 'none'}
    >
      {appliedCoupon ? (
        <div
          className="flex items-center justify-between py-2 px-2.5 bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-700 rounded-lg"
          data-ai-state="coupon-applied"
        >
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
              <Check className="w-2.5 h-2.5 text-white" />
            </div>
            <span className="font-semibold text-emerald-800 dark:text-emerald-200 text-xs">{appliedCoupon}</span>
            <span className="text-[10px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-full font-medium leading-none">
              {hasFreeCoupon ? '100% OFF' : `${couponDiscountPercent}% off 1 item`}
            </span>
          </div>
          <button
            onClick={removeCoupon}
            className="text-[11px] text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-100 font-medium flex-shrink-0"
            data-ai-action="remove-coupon"
            aria-label="Remove applied coupon"
          >
            Remove
          </button>
        </div>
      ) : (
        <div data-ai-state="coupon-not-applied">
          <div className="flex items-center gap-1">
            <Tag className="w-3 h-3 text-slate-400 dark:text-slate-500 flex-shrink-0" />
            <input
              type="text"
              id="cart-coupon-code"
              name="coupon_code"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleApplyCoupon()}
              placeholder="Coupon code"
              className="flex-1 min-w-0 px-2 py-[3px] text-[11px] border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              data-ai-input="coupon-code"
              aria-label="Enter your coupon code"
              autoComplete="off"
            />
            <button
              onClick={handleApplyCoupon}
              disabled={couponLoading || !couponInput.trim()}
              className="px-2 py-[3px] bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 text-[11px] font-medium rounded hover:bg-slate-700 dark:hover:bg-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
              data-ai-action="apply-coupon"
              aria-label="Apply coupon code"
            >
              {couponLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                'Apply'
              )}
            </button>
          </div>
          {couponError && (
            <p className="text-[11px] text-red-600 dark:text-red-400 mt-1 pl-5" role="alert" data-ai-error="coupon">{couponError}</p>
          )}
        </div>
      )}
    </div>
  );
}
