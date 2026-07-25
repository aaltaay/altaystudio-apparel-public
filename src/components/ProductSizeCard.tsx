import { Minus, Plus, Check, X } from 'lucide-react';
import { Product, Size, SizeQuantities, calculateTotalQuantity } from '../lib/supabase';
import { OptimizedImage } from './OptimizedImage';

const MAX_PER_SIZE = 100;
const MAX_TOTAL_PER_PRODUCT = 500;

interface ProductSizeCardProps {
  product: Product;
  sizes: Size[];
  sizeQuantities: SizeQuantities;
  onSizeQuantitiesChange: (productId: string, sizeQuantities: SizeQuantities) => void;
  onRemove: (productId: string) => void;
  disabled?: boolean;
}

export function ProductSizeCard({
  product,
  sizes,
  sizeQuantities,
  onSizeQuantitiesChange,
  onRemove,
  disabled,
}: ProductSizeCardProps) {
  const totalQuantity = calculateTotalQuantity(sizeQuantities);
  const remainingCapacity = MAX_TOTAL_PER_PRODUCT - totalQuantity;
  const hasQuantities = totalQuantity > 0;

  const handleIncrement = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current >= MAX_PER_SIZE || remainingCapacity <= 0) return;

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

    onSizeQuantitiesChange(product.id, {
      ...sizeQuantities,
      [sizeName]: clampedValue,
    });
  };

  return (
    <div
      className={`relative rounded-2xl border-2 transition-all duration-300 overflow-hidden ${
        hasQuantities
          ? 'border-blue-500 bg-slate-800/90 dark:bg-slate-800/90'
          : 'border-slate-600 dark:border-slate-600 bg-slate-800/50 dark:bg-slate-800/80'
      }`}
    >
      <div className="flex items-center gap-3 p-4 border-b border-slate-700">
        <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-700 flex-shrink-0">
          <OptimizedImage
            src={product.image_url || ''}
            alt={product.name}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-slate-100 truncate">{product.name}</h4>
          <p className="text-sm text-slate-400">from ${product.base_price.toFixed(2)}</p>
        </div>
        <div className="flex items-center gap-3">
          {hasQuantities && (
            <div className="flex items-center gap-1.5 bg-blue-500/20 text-blue-400 px-2.5 py-1 rounded-full text-sm font-medium">
              <Check className="w-3.5 h-3.5" />
              <span>{totalQuantity}</span>
            </div>
          )}
          <button
            onClick={() => onRemove(product.id)}
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            aria-label={`Remove ${product.name}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {sizes.map((size) => {
            const qty = sizeQuantities[size.name] || 0;
            const canIncrement = qty < MAX_PER_SIZE && remainingCapacity > 0;
            const hasQty = qty > 0;

            return (
              <div
                key={size.id}
                className={`flex flex-col items-center p-2 rounded-xl transition-all duration-200 ${
                  hasQty
                    ? 'bg-slate-700 border border-blue-500'
                    : 'bg-slate-700/50 border border-slate-600'
                } ${disabled ? 'opacity-50' : ''}`}
              >
                <span className="text-xs font-semibold text-slate-300 mb-1.5">
                  {size.name}
                </span>

                <div className="flex items-center gap-1 flex-nowrap">
                  <button
                    onClick={() => handleDecrement(size.name)}
                    disabled={disabled || qty <= 0}
                    className="w-6 h-6 flex-shrink-0 rounded-full bg-slate-600 hover:bg-slate-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-150 active:scale-95"
                    aria-label={`Decrease ${size.name} quantity`}
                  >
                    <Minus className="w-3 h-3 text-slate-300" />
                  </button>

                  <input
                    type="number"
                    min="0"
                    max={Math.min(MAX_PER_SIZE, qty + remainingCapacity)}
                    value={qty}
                    onChange={(e) => handleInputChange(size.name, e.target.value)}
                    disabled={disabled}
                    className="w-8 h-6 flex-shrink-0 text-center text-sm font-bold bg-transparent text-white border-none focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    aria-label={`${size.name} quantity`}
                  />

                  <button
                    onClick={() => handleIncrement(size.name)}
                    disabled={disabled || !canIncrement}
                    className="w-6 h-6 flex-shrink-0 rounded-full bg-slate-600 hover:bg-slate-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-150 active:scale-95"
                    aria-label={`Increase ${size.name} quantity`}
                  >
                    <Plus className="w-3 h-3 text-slate-300" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {totalQuantity === 0 && (
          <p className="text-center text-sm text-slate-500 mt-3">
            Add sizes to include this product in your order
          </p>
        )}
      </div>
    </div>
  );
}
