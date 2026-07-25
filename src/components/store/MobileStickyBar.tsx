import { useRef } from 'react';
import { ShoppingBag, Check } from 'lucide-react';
import { useAnimation } from '../../context/AnimationContext';
import { useTheme } from '../../context/ThemeContext';
import { QuantitySelector } from './QuantitySelector';

interface SizeInfo {
  size: string;
  surcharge: number;
}

interface MobileStickyBarProps {
  sizes: SizeInfo[];
  selectedSize: string | null;
  onSizeSelect: (size: string) => void;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  totalPrice: number;
  isAdding: boolean;
  onAddToCart: () => void;
  primaryColor?: string;
}

export function MobileStickyBar({
  sizes,
  selectedSize,
  onSizeSelect,
  quantity,
  onQuantityChange,
  totalPrice,
  isAdding,
  onAddToCart,
  primaryColor
}: MobileStickyBarProps) {
  const { triggerFlyToCart } = useAnimation();
  const { theme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const canAddToCart = selectedSize !== null;

  const handleAddToCart = () => {
    if (!canAddToCart) return;

    const buttonRect = buttonRef.current?.getBoundingClientRect();
    if (buttonRect) {
      const startX = buttonRect.left + buttonRect.width / 2;
      const startY = buttonRect.top + buttonRect.height / 2;
      const animationColor = theme === 'dark' ? '#e2e8f0' : '#1e293b';
      triggerFlyToCart(startX, startY, animationColor);
    }

    onAddToCart();
  };

  return (
    <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 safe-area-inset-bottom">
      <div className="px-4 py-3 space-y-3">
        <div>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Select Size: {selectedSize && <span className="text-slate-900 dark:text-white">{selectedSize}</span>}
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {sizes.map((sizeInfo) => {
              const isSelected = selectedSize === sizeInfo.size;

              return (
                <button
                  key={sizeInfo.size}
                  type="button"
                  onClick={() => onSizeSelect(sizeInfo.size)}
                  aria-pressed={isSelected}
                  className={`
                    h-10 px-1 flex flex-col items-center justify-center
                    border-2 transition-all duration-150
                    ${isSelected
                      ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                    }
                    active:scale-[0.95]
                  `}
                >
                  <span className={`text-xs font-medium leading-tight ${
                    isSelected
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}>
                    {sizeInfo.size}
                  </span>
                  {sizeInfo.surcharge > 0 && (
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 leading-none">
                      +${sizeInfo.surcharge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Qty:</span>
            <QuantitySelector
              quantity={quantity}
              onQuantityChange={onQuantityChange}
              size="sm"
              disabled={!selectedSize}
            />
          </div>

          <div className="flex-1 flex items-center justify-between gap-3">
            {canAddToCart && (
              <div className="flex-shrink-0">
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  ${totalPrice.toFixed(2)}
                </p>
              </div>
            )}

            <button
              ref={buttonRef}
              onClick={handleAddToCart}
              disabled={!canAddToCart || isAdding}
              className={`flex-1 h-11 font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                !canAddToCart
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  : isAdding
                  ? 'bg-green-600 text-white'
                  : primaryColor
                  ? 'text-white active:scale-[0.98]'
                  : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 active:scale-[0.98]'
              }`}
              style={canAddToCart && !isAdding && primaryColor ? { backgroundColor: primaryColor } : undefined}
            >
              {isAdding ? (
                <>
                  <Check className="w-4 h-4" />
                  Added
                </>
              ) : canAddToCart ? (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  Add to Bag
                </>
              ) : (
                'Select Size'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
