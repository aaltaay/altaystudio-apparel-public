import React from 'react';
import { X, ShoppingCart, ChevronUp, ChevronDown } from 'lucide-react';
import { useCart, calculateShippingCost } from '../context/CartContext';
import { calculateCartSubtotal } from '../lib/progressive-pricing';
import { CheckoutContent } from './checkout';

interface CartDrawerProps {
  onCheckout: () => void;
  isCheckoutLoading?: boolean;
  onPayLater?: () => Promise<void>;
  isPayLaterLoading?: boolean;
}

export function CartDrawer({
  onCheckout,
  isCheckoutLoading = false,
  onPayLater,
  isPayLaterLoading = false
}: CartDrawerProps) {
  const {
    cart,
    isCartOpen,
    closeCart,
    deliveryMethod,
    couponDiscountType
  } = useCart();
  const [isMobileMinimized, setIsMobileMinimized] = React.useState(false);

  const hasFreeCoupon = couponDiscountType === 'free';
  const subtotal = calculateCartSubtotal(cart);
  const shippingCost = hasFreeCoupon ? 0 : calculateShippingCost(subtotal, deliveryMethod);
  const orderTotal = hasFreeCoupon ? 0 : subtotal + shippingCost;

  if (!isCartOpen) return null;

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-sm z-50 animate-fade-in transition-colors duration-300 ${isMobileMinimized ? 'md:block hidden' : ''}`}
        onClick={closeCart}
        aria-hidden="true"
      />
      <div
        data-testid="cart-drawer"
        data-cart-count={cart.length}
        data-cart-total={orderTotal.toFixed(2)}
        data-delivery-method={deliveryMethod}
        className={`fixed bg-white dark:bg-slate-900 shadow-2xl z-50 flex flex-col transition-all duration-300 ${
          isMobileMinimized
            ? 'bottom-0 left-0 right-0 h-auto rounded-t-2xl animate-slide-in-bottom md:right-0 md:top-0 md:left-auto md:h-full md:w-full md:max-w-md md:rounded-none md:animate-slide-in-right'
            : 'right-0 top-0 h-full w-full max-w-md animate-slide-in-right'
        }`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        {isMobileMinimized ? (
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMinimized(false)}
              className="w-full p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              aria-label="Expand cart"
            >
              <div className="flex items-center gap-3">
                <ShoppingCart className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <div className="text-left">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {cart.length} {cart.length === 1 ? 'Item' : 'Items'}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">Tap to continue editing</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    ${orderTotal.toFixed(2)}
                  </div>
                  {hasFreeCoupon && (
                    <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">FREE</div>
                  )}
                </div>
                <ChevronUp className="w-5 h-5 text-slate-400" />
              </div>
            </button>
          </div>
        ) : null}

        <div className={isMobileMinimized ? 'hidden md:block md:h-full md:flex md:flex-col' : 'h-full flex flex-col'}>
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between transition-colors duration-300">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-blue-600 dark:text-blue-400 transition-colors duration-300" aria-hidden="true" />
              <h2 id="cart-title" className="text-xl font-bold text-slate-900 dark:text-slate-100 transition-colors duration-300">Your Cart</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsMobileMinimized(true)}
                className="md:hidden p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors duration-300"
                aria-label="Minimize cart"
              >
                <ChevronDown className="w-5 h-5 text-slate-600 dark:text-slate-400 transition-colors duration-300" aria-hidden="true" />
              </button>
              <button
                onClick={closeCart}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors duration-300"
                aria-label="Close cart"
              >
                <X className="w-5 h-5 text-slate-600 dark:text-slate-400 transition-colors duration-300" aria-hidden="true" />
              </button>
            </div>
          </div>

          <CheckoutContent
            onCheckout={onCheckout}
            isCheckoutLoading={isCheckoutLoading}
            onPayLater={onPayLater}
            isPayLaterLoading={isPayLaterLoading}
            variant="drawer"
          />
        </div>
      </div>
    </>
  );
}
