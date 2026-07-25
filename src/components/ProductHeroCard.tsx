import { memo, useState } from 'react';
import { Minus, Plus, Check } from 'lucide-react';
import { Product, Size, SizeQuantities, calculateTotalQuantity, calculateWeightedSizeSurcharge } from '../lib/supabase';
import { OptimizedImage } from './OptimizedImage';
import { trackViewContentForGarment, trackSelectGarment } from '../lib/analytics';

const MAX_PER_SIZE = 100;
const MAX_TOTAL_PER_PRODUCT = 500;

interface ProductHeroCardProps {
  product: Product;
  sizes: Size[];
  sizeQuantities: SizeQuantities;
  onSizeQuantitiesChange: (productId: string, sizeQuantities: SizeQuantities) => void;
  disabled?: boolean;
  printSurcharge?: number;
  colorAdjustment?: number;
  onNavigateToColor?: () => void;
}

export const ProductHeroCard = memo(function ProductHeroCard({
  product,
  sizes,
  sizeQuantities,
  onSizeQuantitiesChange,
  disabled,
  printSurcharge = 0,
  colorAdjustment = 0,
  onNavigateToColor,
}: ProductHeroCardProps) {
  const [isPulsing, setIsPulsing] = useState(false);
  const totalQuantity = calculateTotalQuantity(sizeQuantities);
  const remainingCapacity = MAX_TOTAL_PER_PRODUCT - totalQuantity;
  const hasQuantities = totalQuantity > 0;

  const sizeSurcharge = calculateWeightedSizeSurcharge(sizeQuantities, sizes);
  const estimatedSubtotal = totalQuantity * (product.base_price + printSurcharge + colorAdjustment) + sizeSurcharge;

  const handleImageClick = () => {
    if (disabled) return;
    setIsPulsing(true);
    setTimeout(() => setIsPulsing(false), 1600); // 3 pulses at 0.5s each
  };

  const getFabricSpec = (productName: string): string => {
    const specs: Record<string, string> = {
      'Short Sleeve': '100% USA Cotton 5.3 oz',
      'Long Sleeve': '100% USA Cotton 5.3 oz',
      'Hoodie': '100% USA Cotton 8.0 oz',

    };
    return specs[productName] || '';
  };

  const ONE_SIZE_KEY = 'One Size';
  const isOneSize = !product.has_sizes;
  const oneSizeQty = isOneSize ? (sizeQuantities[ONE_SIZE_KEY] || 0) : 0;
  const oneSizeCanIncrement = isOneSize && oneSizeQty < MAX_PER_SIZE && remainingCapacity > 0;

  const handleIncrement = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current >= MAX_PER_SIZE || remainingCapacity <= 0) return;

    if (current === 0) {
      const size = sizes.find(s => s.name === sizeName);
      const sizeSurcharge = size?.surcharge || 0;
      const unitPrice = product.base_price + printSurcharge + colorAdjustment + sizeSurcharge;

      trackViewContentForGarment({
        productId: product.id,
        productName: product.name,
        unitPrice,
        currency: 'USD',
        size: sizeName,
      });

      trackSelectGarment({
        productId: product.id,
        productName: product.name,
        size: sizeName,
        unitPrice,
        currency: 'USD',
      });
    }

    onSizeQuantitiesChange(product.id, {
      ...sizeQuantities,
      [sizeName]: current + 1,
    });
  };

  const handleDecrement = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current <= 0) return;

    onSizeQuantitiesChange(product.id, {
      ...sizeQuantities,
      [sizeName]: current - 1,
    });
  };

  const handleInputChange = (sizeName: string, value: string) => {
    if (disabled) return;
    const numValue = parseInt(value) || 0;
    const current = sizeQuantities[sizeName] || 0;
    const maxAllowed = Math.min(MAX_PER_SIZE, current + remainingCapacity);
    const clampedValue = Math.max(0, Math.min(numValue, maxAllowed));

    if (current === 0 && clampedValue > 0) {
      const size = sizes.find(s => s.name === sizeName);
      const sizeSurcharge = size?.surcharge || 0;
      const unitPrice = product.base_price + printSurcharge + colorAdjustment + sizeSurcharge;

      trackViewContentForGarment({
        productId: product.id,
        productName: product.name,
        unitPrice,
        currency: 'USD',
        size: sizeName,
      });

      trackSelectGarment({
        productId: product.id,
        productName: product.name,
        size: sizeName,
        unitPrice,
        currency: 'USD',
      });
    }

    onSizeQuantitiesChange(product.id, {
      ...sizeQuantities,
      [sizeName]: clampedValue,
    });
  };

  return (
    <div
      data-testid="product-hero-card"
      data-product-id={product.id}
      data-product-name={product.name}
      data-total-quantity={totalQuantity}
      className={`relative rounded-2xl border-2 transition-all duration-300 overflow-hidden bg-white dark:bg-slate-800/90 ${
        hasQuantities
          ? 'border-blue-500 shadow-lg shadow-blue-500/20'
          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
      } ${disabled ? 'opacity-50' : ''}`}
    >
      {hasQuantities && (
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-0.5">
          <button
            onClick={onNavigateToColor}
            className="flex items-center gap-1 bg-blue-500 text-white px-2.5 py-1 rounded-full text-xs font-semibold shadow-lg hover:bg-blue-600 transition-colors cursor-pointer"
            aria-label="Go to color selection"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{totalQuantity}</span>
          </button>
          <button
            onClick={onNavigateToColor}
            className="bg-slate-900/90 dark:bg-slate-700/90 text-white px-2.5 py-1 rounded-full text-xs font-bold shadow-lg hover:bg-slate-800/90 dark:hover:bg-slate-600/90 transition-colors cursor-pointer"
            aria-label="Go to color selection"
          >
            ${estimatedSubtotal.toFixed(2)}
          </button>
        </div>
      )}

      <div
        onClick={handleImageClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleImageClick();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Click to see where to select sizes and quantities"
        className={`aspect-square overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center p-4 transition-all duration-200 ${
          disabled ? '' : 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
        }`}
      >
        <OptimizedImage
          src={product.image_url || ''}
          alt={`${product.name} - Base price $${product.base_price.toFixed(2)}`}
          className="w-full h-full object-contain"
          priority
        />
      </div>

      <div className="p-4">
        <div className="text-center mb-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {product.name}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {getFabricSpec(product.name)}
          </p>
        </div>

        {isOneSize ? (
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Quantity</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleDecrement(ONE_SIZE_KEY)}
                disabled={disabled || oneSizeQty <= 0}
                className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-90"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5 text-slate-700 dark:text-slate-100" />
              </button>
              <div className="w-12 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 flex items-center justify-center">
                <input
                  type="number"
                  min="0"
                  max={Math.min(MAX_PER_SIZE, oneSizeQty + remainingCapacity)}
                  value={oneSizeQty}
                  onChange={(e) => handleInputChange(ONE_SIZE_KEY, e.target.value)}
                  disabled={disabled}
                  className="w-full h-full text-center text-base font-bold bg-transparent text-slate-900 dark:text-white border-none focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label="Quantity"
                />
              </div>
              <button
                onClick={() => handleIncrement(ONE_SIZE_KEY)}
                disabled={disabled || !oneSizeCanIncrement}
                className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-90"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5 text-slate-700 dark:text-slate-100" />
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`grid grid-cols-3 sm:grid-cols-4 gap-2 rounded-xl transition-all duration-150 ${
              isPulsing ? 'animate-[pulse-guide_0.5s_ease-in-out_3]' : ''
            }`}
          >
            {sizes.map((size) => {
              const qty = sizeQuantities[size.name] || 0;
              const canIncrement = qty < MAX_PER_SIZE && remainingCapacity > 0;
              const hasQty = qty > 0;

              return (
                <div
                  key={size.id}
                  data-testid="size-cell"
                  data-size={size.name}
                  data-quantity={qty}
                  data-selected={hasQty}
                  onClick={() => !disabled && canIncrement && handleIncrement(size.name)}
                  role="button"
                  tabIndex={disabled ? -1 : 0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (!disabled && canIncrement) handleIncrement(size.name);
                    }
                  }}
                  className={`flex flex-col items-center p-2 rounded-xl transition-all duration-150 select-none ${
                    hasQty
                      ? 'bg-blue-50 dark:bg-blue-900/30 border-2 border-blue-500'
                      : 'bg-slate-100 dark:bg-slate-700/50 border-2 border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
                  } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
                  aria-label={`${size.name} size, quantity ${qty}. Click to add.`}
                >
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {size.name}
                  </span>
                  <span className={`text-xs font-semibold ${size.surcharge > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}>
                    +${size.surcharge.toFixed(0)}
                  </span>

                  <div className="flex items-center justify-center gap-1 mt-1.5">
                    <button
                      data-testid="decrement-button"
                      data-action="decrement"
                      data-size={size.name}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDecrement(size.name);
                      }}
                      disabled={disabled || qty <= 0}
                      className="w-5 h-5 rounded-full bg-slate-300 dark:bg-slate-500 hover:bg-slate-400 dark:hover:bg-slate-400 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-100 active:scale-90 flex-shrink-0"
                      aria-label={`Decrease ${size.name} quantity`}
                    >
                      <Minus className="w-3 h-3 text-slate-700 dark:text-slate-100" />
                    </button>

                    <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-600 flex items-center justify-center flex-shrink-0">
                      <input
                        data-testid="quantity-input"
                        data-size={size.name}
                        type="number"
                        min="0"
                        max={Math.min(MAX_PER_SIZE, qty + remainingCapacity)}
                        value={qty}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleInputChange(size.name, e.target.value)}
                        disabled={disabled}
                        className="w-full h-full text-center text-xs font-bold bg-transparent text-slate-900 dark:text-white border-none focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        aria-label={`${size.name} quantity`}
                      />
                    </div>

                    <button
                      data-testid="increment-button"
                      data-action="increment"
                      data-size={size.name}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleIncrement(size.name);
                      }}
                      disabled={disabled || !canIncrement}
                      className="w-5 h-5 rounded-full bg-slate-300 dark:bg-slate-500 hover:bg-slate-400 dark:hover:bg-slate-400 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-100 active:scale-90 flex-shrink-0"
                      aria-label={`Increase ${size.name} quantity`}
                    >
                      <Plus className="w-3 h-3 text-slate-700 dark:text-slate-100" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});
