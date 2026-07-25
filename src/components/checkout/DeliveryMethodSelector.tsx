import { useRef, useEffect } from 'react';
import { MapPin, Truck, ChevronDown } from 'lucide-react';
import { DeliveryMethod, PickupLocation, SHIPPING_CONFIG } from '../../context/CartContext';
import { ShippingAddressForm } from '../ShippingAddressForm';
import { trackEvent, SelectDeliveryMethodParams } from '../../lib/analytics';

interface DeliveryMethodSelectorProps {
  deliveryMethod: DeliveryMethod;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  setPickupLocation: (location: PickupLocation | null) => void;
  subtotal: number;
  shippingCost: number;
  appliedCoupon: string | null;
  isExpanded: boolean;
  setIsExpanded: (expanded: boolean) => void;
  onShippingAddressValidChange: (valid: boolean) => void;
  highlight?: boolean;
  variant?: 'drawer' | 'page';
}

export function DeliveryMethodSelector({
  deliveryMethod,
  setDeliveryMethod,
  setPickupLocation,
  subtotal,
  shippingCost,
  appliedCoupon,
  isExpanded,
  setIsExpanded,
  onShippingAddressValidChange,
  highlight = false,
  variant = 'drawer'
}: DeliveryMethodSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isExpandedRef = useRef(isExpanded);
  isExpandedRef.current = isExpanded;

  useEffect(() => {
    if (variant === 'page') return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node) &&
        isExpandedRef.current
      ) {
        setIsExpanded(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [setIsExpanded, variant]);

  const handleDeliveryChange = (newMethod: DeliveryMethod) => {
    const params: SelectDeliveryMethodParams = {
      delivery_method: newMethod,
      cart_subtotal: subtotal,
      free_shipping_qualified: subtotal >= SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD,
    };
    trackEvent('select_delivery_method', params);
    setDeliveryMethod(newMethod);
    if (newMethod === 'pickup') {
      setPickupLocation('demo-city');
    } else {
      setPickupLocation(null);
    }
  };

  if (variant === 'page') {
    return (
      <div className="space-y-3">
        <label
          className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
            deliveryMethod === 'pickup'
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-400'
              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          }`}
        >
          <input
            type="radio"
            name="delivery-method"
            value="pickup"
            checked={deliveryMethod === 'pickup'}
            onChange={() => handleDeliveryChange('pickup')}
            className="w-5 h-5 text-blue-600"
          />
          <MapPin className={`w-5 h-5 ${deliveryMethod === 'pickup' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'}`} />
          <div className="flex-1">
            <span className={`font-medium ${deliveryMethod === 'pickup' ? 'text-blue-900 dark:text-blue-100' : 'text-slate-900 dark:text-slate-100'}`}>
              Local Pickup
            </span>
            <p className="text-sm text-slate-500 dark:text-slate-400">Free - Pick up in Demo City, ST</p>
          </div>
          <span className="font-semibold text-green-600 dark:text-green-400">FREE</span>
        </label>

        <label
          className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
            deliveryMethod === 'shipping'
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-400'
              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
          }`}
        >
          <input
            type="radio"
            name="delivery-method"
            value="shipping"
            checked={deliveryMethod === 'shipping'}
            onChange={() => handleDeliveryChange('shipping')}
            className="w-5 h-5 text-blue-600"
          />
          <Truck className={`w-5 h-5 ${deliveryMethod === 'shipping' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'}`} />
          <div className="flex-1">
            <span className={`font-medium ${deliveryMethod === 'shipping' ? 'text-blue-900 dark:text-blue-100' : 'text-slate-900 dark:text-slate-100'}`}>
              Ship to Address
            </span>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {subtotal >= SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD
                ? 'Free shipping on orders over $100'
                : `$${SHIPPING_CONFIG.STANDARD_SHIPPING_FEE} shipping fee`}
            </p>
          </div>
          <span className={`font-semibold ${shippingCost === 0 ? 'text-green-600 dark:text-green-400' : 'text-slate-900 dark:text-slate-100'}`}>
            {shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}
          </span>
        </label>

        {deliveryMethod === 'shipping' && (
          <div className="mt-6">
            <ShippingAddressForm onValidChange={onShippingAddressValidChange} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`border rounded-lg overflow-hidden transition-shadow duration-300 ${highlight ? 'animate-amber-highlight' : 'border-slate-200 dark:border-slate-700'}`}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-200"
        aria-expanded={isExpanded}
        aria-controls="delivery-options-content"
      >
        <div className="flex items-center gap-2 flex-wrap">
          {deliveryMethod === 'pickup' ? (
            <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          ) : deliveryMethod === 'shipping' ? (
            <Truck className="w-4 h-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          ) : (
            <Truck className="w-4 h-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          )}
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {deliveryMethod === 'pickup' ? 'Local Pickup' : deliveryMethod === 'shipping' ? 'Shipping' : 'Select Delivery'}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {deliveryMethod === 'pickup' ? '(Free)' : deliveryMethod === 'shipping' ? `($${shippingCost.toFixed(2)})` : '(Required)'}
          </span>
          {appliedCoupon && (
            <span className="text-xs bg-emerald-500 text-white px-1.5 py-0.5 rounded-full font-medium">
              {appliedCoupon}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 flex-shrink-0 ${isExpanded ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div
        id="delivery-options-content"
        className={`overflow-hidden transition-all duration-300 ease-in-out ${isExpanded ? 'max-h-[800px]' : 'max-h-0'}`}
      >
        <div className="px-3 pb-3 space-y-2 border-t border-slate-100 dark:border-slate-700">
          <div className="space-y-1 pt-2">
            <label className={`flex items-center gap-2 p-2 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
              deliveryMethod === 'pickup'
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-400'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}>
              <input
                type="radio"
                name="delivery"
                value="pickup"
                checked={deliveryMethod === 'pickup'}
                onChange={() => handleDeliveryChange('pickup')}
                className="w-4 h-4 text-blue-600"
              />
              <MapPin className={`w-4 h-4 transition-colors duration-300 ${
                deliveryMethod === 'pickup' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`} aria-hidden="true" />
              <div className="flex-1">
                <span className={`text-sm font-medium ${
                  deliveryMethod === 'pickup' ? 'text-blue-900 dark:text-blue-100' : 'text-slate-900 dark:text-slate-100'
                }`}>Local Pickup</span>
                <span className="text-xs text-green-600 dark:text-green-400 ml-2">Free</span>
              </div>
            </label>
            <label className={`flex items-center gap-2 p-2 border-2 rounded-lg cursor-pointer transition-all duration-200 ${
              deliveryMethod === 'shipping'
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-400'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}>
              <input
                type="radio"
                name="delivery"
                value="shipping"
                checked={deliveryMethod === 'shipping'}
                onChange={() => handleDeliveryChange('shipping')}
                className="w-4 h-4 text-blue-600"
              />
              <Truck className={`w-4 h-4 transition-colors duration-300 ${
                deliveryMethod === 'shipping' ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'
              }`} aria-hidden="true" />
              <div className="flex-1">
                <span className={`text-sm font-medium ${
                  deliveryMethod === 'shipping' ? 'text-blue-900 dark:text-blue-100' : 'text-slate-900 dark:text-slate-100'
                }`}>Shipping</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                  {shippingCost === 0 ? 'Free over $100' : `$${shippingCost.toFixed(2)}`}
                </span>
              </div>
            </label>
          </div>

          <ShippingAddressForm onValidChange={onShippingAddressValidChange} />
        </div>
      </div>
    </div>
  );
}
