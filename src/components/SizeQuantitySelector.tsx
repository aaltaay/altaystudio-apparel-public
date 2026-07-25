import { Minus, Plus } from 'lucide-react';
import { Size, SizeQuantities, calculateTotalQuantity } from '../lib/supabase';

const MAX_PER_SIZE = 100;
const MAX_TOTAL = 500;

interface SizeQuantitySelectorProps {
  sizes: Size[];
  sizeQuantities: SizeQuantities;
  onSizeQuantitiesChange: (sizeQuantities: SizeQuantities) => void;
  disabled?: boolean;
  basePrice?: number;
  printSurcharge?: number;
  colorAdjustment?: number;
}

export function SizeQuantitySelector({
  sizes,
  sizeQuantities,
  onSizeQuantitiesChange,
  disabled,
}: SizeQuantitySelectorProps) {
  const totalQuantity = calculateTotalQuantity(sizeQuantities);
  const remainingCapacity = MAX_TOTAL - totalQuantity;

  const handleIncrement = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current >= MAX_PER_SIZE || remainingCapacity <= 0) return;

    onSizeQuantitiesChange({
      ...sizeQuantities,
      [sizeName]: current + 1,
    });
  };

  const handleDecrement = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current <= 0) return;

    onSizeQuantitiesChange({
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

    onSizeQuantitiesChange({
      ...sizeQuantities,
      [sizeName]: clampedValue,
    });
  };

  return (
    <div className="space-y-4">
      <div className="text-center">
        <h3 className="text-base font-medium text-slate-700 dark:text-slate-300">
          Enter Quantities
        </h3>
        <a
          href="/size-guide"
          className="text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 underline underline-offset-2 transition-colors"
        >
          Need help with sizing?
        </a>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4 max-w-3xl mx-auto">
        {sizes.map((size) => {
          const qty = sizeQuantities[size.name] || 0;
          const canIncrement = qty < MAX_PER_SIZE && remainingCapacity > 0;
          const hasQuantity = qty > 0;

          return (
            <div
              key={size.id}
              className={`flex flex-col items-center p-3 md:p-4 rounded-xl transition-all duration-200 ${
                hasQuantity
                  ? 'bg-white dark:bg-slate-700 border-2 border-blue-500'
                  : 'bg-slate-50 dark:bg-slate-800/80 border-2 border-slate-200 dark:border-slate-600'
              } ${disabled ? 'opacity-50' : ''}`}
            >
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2">
                {size.name}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDecrement(size.name)}
                  disabled={disabled || qty <= 0}
                  className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-150 active:scale-95"
                  aria-label={`Decrease ${size.name} quantity`}
                >
                  <Minus className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </button>

                <input
                  type="number"
                  min="0"
                  max={Math.min(MAX_PER_SIZE, qty + remainingCapacity)}
                  value={qty}
                  onChange={(e) => handleInputChange(size.name, e.target.value)}
                  disabled={disabled}
                  className="w-12 h-9 text-center text-lg font-bold bg-white dark:bg-slate-600 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-500 rounded-md hover:border-slate-400 dark:hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors cursor-text [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label={`${size.name} quantity`}
                />

                <button
                  onClick={() => handleIncrement(size.name)}
                  disabled={disabled || !canIncrement}
                  className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-150 active:scale-95"
                  aria-label={`Increase ${size.name} quantity`}
                >
                  <Plus className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {totalQuantity === 0 && (
        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          Add at least 1 item to continue
        </p>
      )}
    </div>
  );
}
