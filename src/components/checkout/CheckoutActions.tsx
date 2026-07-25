import { Loader2, Clock, Sparkles } from 'lucide-react';
import { DeliveryMethod } from '../../context/CartContext';
import { CartItem } from '../../lib/supabase';

interface CheckoutActionsProps {
  cart: CartItem[];
  deliveryMethod: DeliveryMethod;
  isCustomerEmailValid: boolean;
  isShippingAddressValid: boolean;
  hasFreeCoupon: boolean;
  onCheckout: () => void;
  isCheckoutLoading: boolean;
  onPayLater?: () => Promise<void>;
  isPayLaterLoading?: boolean;
  onDisabledClick?: () => void;
  variant?: 'drawer' | 'page';
}

export function CheckoutActions({
  cart,
  deliveryMethod,
  isCustomerEmailValid,
  isShippingAddressValid,
  hasFreeCoupon,
  onCheckout,
  isCheckoutLoading,
  onPayLater,
  isPayLaterLoading = false,
  onDisabledClick,
  variant = 'drawer'
}: CheckoutActionsProps) {
  const hasPrintedItems = cart.some(item =>
    (item.artwork && item.artwork.length > 0) ||
    (item.artworkFiles && item.artworkFiles.length > 0)
  );

  const isDisabled = !deliveryMethod ||
    isCheckoutLoading ||
    isPayLaterLoading ||
    !isCustomerEmailValid ||
    (hasFreeCoupon && deliveryMethod === 'shipping' && !isShippingAddressValid);

  if (variant === 'page') {
    return (
      <>
        {onPayLater && !hasFreeCoupon && (
          <div className="mt-6 text-center">
            <button
              onClick={onPayLater}
              disabled={!deliveryMethod || isPayLaterLoading || !isCustomerEmailValid}
              className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              data-ai-action="pay-later"
            >
              {isPayLaterLoading ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Creating order...</span>
                </>
              ) : (
                <>
                  <Clock className="w-3 h-3" />
                  <span>Pay Later</span>
                </>
              )}
            </button>
          </div>
        )}

        <button
          onClick={isDisabled ? onDisabledClick : onCheckout}
          aria-disabled={isDisabled}
          className={`w-full mt-3 font-semibold py-4 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 ${
            isDisabled
              ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
              : hasFreeCoupon
                ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white hover:shadow-emerald-500/50 transform hover:scale-105 active:scale-95'
                : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white hover:shadow-blue-500/50 transform hover:scale-105 active:scale-95'
          }`}
          data-ai-action="proceed-to-payment"
          aria-label={hasFreeCoupon ? 'Complete complimentary order' : 'Proceed to checkout'}
        >
          {isCheckoutLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Processing...</span>
            </>
          ) : hasFreeCoupon ? (
            'Complete Order'
          ) : (
            'Proceed to Checkout'
          )}
        </button>

        {hasPrintedItems && (
          <div className="mt-4 p-3 bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 rounded-lg">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-sky-700 dark:text-sky-300">Design Review:</span> Our team will review your artwork and send a mockup for approval before printing.
              </p>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {onPayLater && !hasFreeCoupon && (
        <div className="mb-2 text-center">
          <button
            onClick={onPayLater}
            disabled={!deliveryMethod || isPayLaterLoading || !isCustomerEmailValid}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            data-ai-action="pay-later"
          >
            {isPayLaterLoading ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Creating order...</span>
              </>
            ) : (
              <>
                <Clock className="w-3 h-3" />
                <span>Pay Later</span>
              </>
            )}
          </button>
        </div>
      )}

      <button
        data-testid="checkout-button"
        data-action="checkout"
        onClick={isDisabled ? onDisabledClick : onCheckout}
        aria-disabled={isDisabled}
        className={`w-full font-semibold py-3 rounded-xl transition-all duration-300 shadow-lg flex items-center justify-center gap-2 ${
          isDisabled
            ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
            : hasFreeCoupon
              ? 'bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 dark:from-emerald-500 dark:to-emerald-600 dark:hover:from-emerald-600 dark:hover:to-emerald-700 text-white hover:shadow-emerald-500/50 transform hover:scale-[1.02] active:scale-[0.98]'
              : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 dark:from-blue-500 dark:to-blue-600 dark:hover:from-blue-600 dark:hover:to-blue-700 text-white hover:shadow-blue-500/50 transform hover:scale-[1.02] active:scale-[0.98]'
        }`}
      >
        {isCheckoutLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Preparing checkout...</span>
          </>
        ) : hasFreeCoupon ? (
          'Complete Complimentary Order'
        ) : (
          'Proceed to Checkout'
        )}
      </button>

      {hasPrintedItems && (
        <div className="mt-3 p-3 bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 rounded-lg">
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 dark:text-slate-300">
              <span className="font-semibold text-sky-700 dark:text-sky-300">Design Review:</span> Our team will review your artwork and send a mockup for approval before printing.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
