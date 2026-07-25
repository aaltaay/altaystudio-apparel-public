import { useState, useEffect, useRef, useCallback } from 'react';
import { Package, Truck, CreditCard, AlertTriangle } from 'lucide-react';
import { useCart, calculateShippingCost } from '../../context/CartContext';
import { useProducts } from '../../hooks/useProducts';
import { calculateCartSubtotal, calculateCartTotalQuantity } from '../../lib/progressive-pricing';
import { calculateCouponDiscount, hasOnlyEligibleItems, getIneligibleCartItems } from '../../lib/coupon-utils';
import { CartItemsList } from './CartItemsList';
import { DeliveryMethodSelector } from './DeliveryMethodSelector';
import { OrderSummary } from './OrderSummary';
import { CheckoutActions } from './CheckoutActions';
import { OrderBump } from './OrderBump';
import { CustomerEmailForm } from '../CustomerEmailForm';

interface CheckoutContentProps {
  onCheckout: () => void;
  isCheckoutLoading?: boolean;
  onPayLater?: () => Promise<void>;
  isPayLaterLoading?: boolean;
  variant?: 'drawer' | 'page';
}

export function CheckoutContent({
  onCheckout,
  isCheckoutLoading = false,
  onPayLater,
  isPayLaterLoading = false,
  variant = 'drawer'
}: CheckoutContentProps) {
  const {
    cart,
    updateQuantity,
    updateItemSizeQuantity,
    updateCartItemColor,
    updateCartItemProductQuantity,
    removeFromCart,
    deliveryMethod,
    setDeliveryMethod,
    setPickupLocation,
    appliedCoupon,
    couponDiscountType,
    couponDiscountPercent,
    couponApplicableProducts,
    applyCoupon,
    removeCoupon
  } = useCart();
  const { colors } = useProducts();

  const [isDeliveryExpanded, setIsDeliveryExpanded] = useState(false);
  const [isCustomerEmailValid, setIsCustomerEmailValid] = useState(false);
  const [isShippingAddressValid, setIsShippingAddressValid] = useState(false);
  const [highlightField, setHighlightField] = useState<'delivery' | 'email' | null>(null);

  const deliveryRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLDivElement>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const hasFreeCoupon = couponDiscountType === 'free';

  const subtotal = calculateCartSubtotal(cart);
  const totalQuantity = calculateCartTotalQuantity(cart);
  const cartEligible = hasOnlyEligibleItems(cart, couponApplicableProducts);
  const ineligibleItems = getIneligibleCartItems(cart, couponApplicableProducts);
  const effectiveFreeCoupon = hasFreeCoupon && cartEligible;

  useEffect(() => {
    if (effectiveFreeCoupon || !deliveryMethod) {
      setIsDeliveryExpanded(true);
    }
  }, [effectiveFreeCoupon, deliveryMethod]);
  const shippingCost = effectiveFreeCoupon ? 0 : calculateShippingCost(subtotal, deliveryMethod);
  const couponResult = calculateCouponDiscount(cart, subtotal, couponDiscountType, couponDiscountPercent, couponApplicableProducts);
  const percentDiscount = couponResult.discountAmount;
  const discountedSubtotal = effectiveFreeCoupon ? 0 : subtotal - percentDiscount;
  const orderTotal = effectiveFreeCoupon ? 0 : discountedSubtotal + shippingCost;

  const handleDisabledCheckoutClick = useCallback(() => {
    clearTimeout(highlightTimerRef.current);

    let target: 'delivery' | 'email' = 'delivery';
    let ref = deliveryRef;

    if (!deliveryMethod) {
      target = 'delivery';
      ref = deliveryRef;
      setIsDeliveryExpanded(true);
    } else if (!isCustomerEmailValid) {
      target = 'email';
      ref = emailRef;
    } else if (effectiveFreeCoupon && deliveryMethod === 'shipping' && !isShippingAddressValid) {
      target = 'delivery';
      ref = deliveryRef;
      setIsDeliveryExpanded(true);
    }

    setHighlightField(target);
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    highlightTimerRef.current = setTimeout(() => {
      setHighlightField(null);
    }, 2000);
  }, [deliveryMethod, isCustomerEmailValid, isShippingAddressValid, effectiveFreeCoupon]);

  const couponRestrictionWarning = appliedCoupon && couponApplicableProducts && ineligibleItems.length > 0 ? (
    <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/50 rounded-xl">
      <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
          Your coupon is only valid for shirts
        </p>
        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
          Remove {ineligibleItems.map(i => i.productType).join(', ')} from your cart to apply this coupon.
        </p>
      </div>
    </div>
  ) : null;

  if (variant === 'page') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {couponRestrictionWarning}
          <section
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-6"
            aria-labelledby="cart-items-heading"
            data-ai-section="cart-items"
          >
            <h2 id="cart-items-heading" className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Order Items ({totalQuantity} items)
            </h2>

            <CartItemsList
              cart={cart}
              colors={colors}
              subtotal={subtotal}
              deliveryMethod={deliveryMethod}
              onUpdateQuantity={updateQuantity}
              onUpdateSizeQuantity={updateItemSizeQuantity}
              onUpdateColor={updateCartItemColor}
              onUpdateProductQuantity={updateCartItemProductQuantity}
              onRemove={removeFromCart}
              variant="page"
            />
          </section>

          <OrderBump variant="page" />

          <section
            ref={deliveryRef}
            className={`bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-6 transition-shadow duration-300 ${highlightField === 'delivery' ? 'animate-amber-highlight' : ''}`}
            aria-labelledby="delivery-heading"
            data-ai-section="delivery-method"
          >
            <h2 id="delivery-heading" className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Delivery Method
            </h2>

            <DeliveryMethodSelector
              deliveryMethod={deliveryMethod}
              setDeliveryMethod={setDeliveryMethod}
              setPickupLocation={setPickupLocation}
              subtotal={subtotal}
              shippingCost={shippingCost}
              appliedCoupon={appliedCoupon}
              isExpanded={isDeliveryExpanded}
              setIsExpanded={setIsDeliveryExpanded}
              onShippingAddressValidChange={setIsShippingAddressValid}
              variant="page"
            />
          </section>

          <section
            ref={emailRef}
            className={`bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-6 transition-shadow duration-300 ${highlightField === 'email' ? 'animate-amber-highlight' : ''}`}
            aria-labelledby="contact-heading"
            data-ai-section="contact-info"
          >
            <h2 id="contact-heading" className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">
              Contact Information
            </h2>
            <CustomerEmailForm onValidChange={setIsCustomerEmailValid} />
          </section>
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-6 sticky top-8" data-ai-section="order-summary">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Order Summary
            </h2>

            <OrderSummary
              subtotal={subtotal}
              shippingCost={shippingCost}
              percentDiscount={percentDiscount}
              orderTotal={orderTotal}
              deliveryMethod={deliveryMethod}
              appliedCoupon={appliedCoupon}
              couponDiscountType={couponDiscountType}
              couponDiscountPercent={couponDiscountPercent}
              applyCoupon={applyCoupon}
              removeCoupon={removeCoupon}
              variant="page"
            />

            <CheckoutActions
              cart={cart}
              deliveryMethod={deliveryMethod}
              isCustomerEmailValid={isCustomerEmailValid}
              isShippingAddressValid={isShippingAddressValid}
              hasFreeCoupon={effectiveFreeCoupon}
              onCheckout={onCheckout}
              isCheckoutLoading={isCheckoutLoading}
              onPayLater={onPayLater}
              isPayLaterLoading={isPayLaterLoading}
              onDisabledClick={handleDisabledCheckoutClick}
              variant="page"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto p-4">
        {couponRestrictionWarning && (
          <div className="mb-4">{couponRestrictionWarning}</div>
        )}
        {cart.length > 0 && (
          <div className="mb-4 space-y-0">
            <div ref={deliveryRef}>
              <DeliveryMethodSelector
                deliveryMethod={deliveryMethod}
                setDeliveryMethod={setDeliveryMethod}
                setPickupLocation={setPickupLocation}
                subtotal={subtotal}
                shippingCost={shippingCost}
                appliedCoupon={appliedCoupon}
                isExpanded={isDeliveryExpanded}
                setIsExpanded={setIsDeliveryExpanded}
                onShippingAddressValidChange={setIsShippingAddressValid}
                highlight={highlightField === 'delivery'}
                variant="drawer"
              />
            </div>
            <div ref={emailRef}>
              <CustomerEmailForm
                onValidChange={setIsCustomerEmailValid}
                highlight={highlightField === 'email'}
              />
            </div>
          </div>
        )}

        <CartItemsList
          cart={cart}
          colors={colors}
          subtotal={subtotal}
          deliveryMethod={deliveryMethod}
          onUpdateQuantity={updateQuantity}
          onUpdateSizeQuantity={updateItemSizeQuantity}
          onUpdateColor={updateCartItemColor}
          onUpdateProductQuantity={updateCartItemProductQuantity}
          onRemove={removeFromCart}
          variant="drawer"
        />

        {cart.length > 0 && (
          <div className="mt-4">
            <OrderBump variant="drawer" />
          </div>
        )}
      </div>

      {cart.length > 0 && (
        <div className="border-t border-slate-200 dark:border-slate-700 flex flex-col transition-colors duration-300 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_12px_rgba(0,0,0,0.3)]">
          <OrderSummary
            subtotal={subtotal}
            shippingCost={shippingCost}
            percentDiscount={percentDiscount}
            orderTotal={orderTotal}
            deliveryMethod={deliveryMethod}
            appliedCoupon={appliedCoupon}
            couponDiscountType={couponDiscountType}
            couponDiscountPercent={couponDiscountPercent}
            applyCoupon={applyCoupon}
            removeCoupon={removeCoupon}
            variant="drawer"
          />

          <div className="px-4 pb-3">
            <CheckoutActions
              cart={cart}
              deliveryMethod={deliveryMethod}
              isCustomerEmailValid={isCustomerEmailValid}
              isShippingAddressValid={isShippingAddressValid}
              hasFreeCoupon={effectiveFreeCoupon}
              onCheckout={onCheckout}
              isCheckoutLoading={isCheckoutLoading}
              onPayLater={onPayLater}
              isPayLaterLoading={isPayLaterLoading}
              onDisabledClick={handleDisabledCheckoutClick}
              variant="drawer"
            />
          </div>
        </div>
      )}
    </>
  );
}
