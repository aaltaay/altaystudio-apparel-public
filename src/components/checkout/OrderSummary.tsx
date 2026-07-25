import { CreditCard } from 'lucide-react';
import { DeliveryMethod, calculateShippingCost } from '../../context/CartContext';
import { CouponSection } from './CouponSection';

interface OrderSummaryProps {
  subtotal: number;
  shippingCost: number;
  percentDiscount: number;
  orderTotal: number;
  deliveryMethod: DeliveryMethod;
  appliedCoupon: string | null;
  couponDiscountType: 'free' | 'percent' | null;
  couponDiscountPercent: number | null;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  removeCoupon: () => void;
  variant?: 'drawer' | 'page';
}

export function OrderSummary({
  subtotal,
  shippingCost,
  percentDiscount,
  orderTotal,
  deliveryMethod,
  appliedCoupon,
  couponDiscountType,
  couponDiscountPercent,
  applyCoupon,
  removeCoupon,
  variant = 'drawer'
}: OrderSummaryProps) {
  const hasFreeCoupon = couponDiscountType === 'free';
  const hasPercentCoupon = couponDiscountType === 'percent' && couponDiscountPercent;
  const hasAnyCoupon = hasFreeCoupon || hasPercentCoupon;

  if (variant === 'page') {
    return (
      <div data-ai-section="order-summary">
        <CouponSection
          appliedCoupon={appliedCoupon}
          couponDiscountType={couponDiscountType}
          couponDiscountPercent={couponDiscountPercent}
          applyCoupon={applyCoupon}
          removeCoupon={removeCoupon}
          variant="page"
        />

        <div className="space-y-3 border-t border-slate-200 dark:border-slate-700 pt-4 mt-6">
          <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span className={hasFreeCoupon ? 'line-through' : ''}>${subtotal.toFixed(2)}</span>
          </div>

          <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400">
            <span>Shipping</span>
            <span className={hasFreeCoupon ? 'text-emerald-600 dark:text-emerald-400' : shippingCost === 0 ? 'text-green-600 dark:text-green-400' : ''}>
              {hasFreeCoupon || shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}
            </span>
          </div>

          {hasFreeCoupon && (
            <div className="flex justify-between text-sm text-emerald-700 dark:text-emerald-300 font-medium">
              <span>Coupon Discount</span>
              <span>-${(subtotal + calculateShippingCost(subtotal, deliveryMethod)).toFixed(2)}</span>
            </div>
          )}

          {hasPercentCoupon && (
            <div className="flex justify-between text-sm text-emerald-700 dark:text-emerald-300 font-medium">
              <span>{couponDiscountPercent}% off highest item</span>
              <span>-${percentDiscount.toFixed(2)}</span>
            </div>
          )}

          <div className="flex justify-between text-lg font-bold text-slate-900 dark:text-slate-100 pt-3 border-t border-slate-200 dark:border-slate-700">
            <span>Total</span>
            {hasFreeCoupon ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400 line-through">${(subtotal + calculateShippingCost(subtotal, deliveryMethod)).toFixed(2)}</span>
                <span className="text-emerald-600 dark:text-emerald-400">$0.00</span>
              </div>
            ) : hasPercentCoupon ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-400 line-through">${(subtotal + shippingCost).toFixed(2)}</span>
                <span className="text-emerald-600 dark:text-emerald-400">${orderTotal.toFixed(2)}</span>
              </div>
            ) : (
              <span className="text-blue-600 dark:text-blue-400">${orderTotal.toFixed(2)}</span>
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            {hasFreeCoupon ? 'Complimentary order - no payment required' : 'Tax calculated at checkout'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-shrink-0 bg-white dark:bg-slate-900">
      <div className="px-4 pt-2.5 space-y-2.5">
        <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400">
          <span>Subtotal</span>
          <span className={hasFreeCoupon ? 'line-through' : ''}>${subtotal.toFixed(2)}</span>
        </div>

        <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-400">
          <span>Shipping</span>
          {hasFreeCoupon ? (
            <span className="text-emerald-600 dark:text-emerald-400">FREE</span>
          ) : shippingCost === 0 ? (
            <span className="text-green-600 dark:text-green-400">FREE</span>
          ) : (
            <span>${shippingCost.toFixed(2)}</span>
          )}
        </div>

        {hasAnyCoupon && (
          <div className="flex justify-between items-center text-xs">
            <span className="text-emerald-700 dark:text-emerald-300 font-medium">
              {hasFreeCoupon ? 'Discount' : `${couponDiscountPercent}% off highest item`}
            </span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              -${hasFreeCoupon
                ? (subtotal + calculateShippingCost(subtotal, deliveryMethod)).toFixed(2)
                : percentDiscount.toFixed(2)
              }
            </span>
          </div>
        )}
      </div>

      <div className="px-4 pt-2 pb-1">
        <CouponSection
          appliedCoupon={appliedCoupon}
          couponDiscountType={couponDiscountType}
          couponDiscountPercent={couponDiscountPercent}
          applyCoupon={applyCoupon}
          removeCoupon={removeCoupon}
          variant="drawer"
        />
      </div>

      <div className="px-4 pb-2 pt-0.5">
        <div className="flex justify-between items-center">
          <span className="font-bold text-slate-900 dark:text-slate-100">Order Total:</span>
          {hasFreeCoupon ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400 line-through">${(subtotal + calculateShippingCost(subtotal, deliveryMethod)).toFixed(2)}</span>
              <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">$0.00</span>
            </div>
          ) : hasPercentCoupon ? (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400 line-through">${(subtotal + shippingCost).toFixed(2)}</span>
              <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">${orderTotal.toFixed(2)}</span>
            </div>
          ) : (
            <span className="text-xl font-bold text-blue-600 dark:text-blue-400">${orderTotal.toFixed(2)}</span>
          )}
        </div>

        {hasFreeCoupon ? (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
            Complimentary order - no payment required
          </p>
        ) : (
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Tax calculated at checkout
          </p>
        )}
      </div>
    </div>
  );
}
