import { memo, useState, useRef, useEffect } from 'react';
import { Minus, Plus, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Product, Size, SizeQuantities, calculateTotalQuantity, calculateWeightedSizeSurcharge } from '../lib/supabase';
import { OptimizedImage } from './OptimizedImage';
import { trackViewContentForGarment, trackSelectGarment } from '../lib/analytics';

const MAX_PER_SIZE = 100;
const MAX_TOTAL_PER_PRODUCT = 500;

interface GarmentCarouselProps {
  products: Product[];
  sizes: Size[];
  productSizeQuantities: Record<string, SizeQuantities>;
  onSizeQuantitiesChange: (productId: string, sizeQuantities: SizeQuantities) => void;
  printSurcharge?: number;
  colorAdjustment?: number;
  onNavigateToColor?: () => void;
  disabled?: boolean;
}

export const GarmentCarousel = memo(function GarmentCarousel({
  products,
  sizes,
  productSizeQuantities,
  onSizeQuantitiesChange,
  printSurcharge = 0,
  colorAdjustment = 0,
  onNavigateToColor,
  disabled,
}: GarmentCarouselProps) {
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (products.length > 0 && !activeProductId) {
      setActiveProductId(products[0].id);
    }
  }, [products, activeProductId]);

  const activeProduct = products.find(p => p.id === activeProductId) || products[0];

  if (!activeProduct) return null;

  return (
    <div>
      <GarmentThumbnailRow
        products={products}
        activeProductId={activeProduct.id}
        onSelect={setActiveProductId}
        productSizeQuantities={productSizeQuantities}
        scrollRef={scrollRef}
        disabled={disabled}
      />

      <SizeGrid
        key={activeProduct.id}
        product={activeProduct}
        sizes={sizes}
        sizeQuantities={productSizeQuantities[activeProduct.id] || {}}
        onSizeQuantitiesChange={onSizeQuantitiesChange}
        printSurcharge={printSurcharge}
        colorAdjustment={colorAdjustment}
        onNavigateToColor={onNavigateToColor}
        disabled={disabled}
      />
    </div>
  );
});

const FABRIC_SPECS: Record<string, string> = {
  'Short Sleeve': '100% USA Cotton 5.3 oz',
  'Long Sleeve': '100% USA Cotton 5.3 oz',
  'Hoodie': '100% USA Cotton 8.0 oz',

};

const ONE_SIZE_KEY = 'One Size';

interface GarmentThumbnailRowProps {
  products: Product[];
  activeProductId: string;
  onSelect: (productId: string) => void;
  productSizeQuantities: Record<string, SizeQuantities>;
  scrollRef: React.RefObject<HTMLDivElement>;
  disabled?: boolean;
}

const GarmentThumbnailRow = memo(function GarmentThumbnailRow({
  products,
  activeProductId,
  onSelect,
  productSizeQuantities,
  scrollRef,
  disabled,
}: GarmentThumbnailRowProps) {
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.6;
    el.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
  };

  return (
    <div className="relative mb-6">
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 dark:bg-slate-700/90 shadow-lg flex items-center justify-center hover:bg-white dark:hover:bg-slate-600 transition-colors"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-4 h-4 text-slate-700 dark:text-slate-200" />
        </button>
      )}

      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scroll-smooth scrollbar-hide pb-1 px-1"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {products.map((product) => {
          const isActive = product.id === activeProductId;
          const qty = calculateTotalQuantity(productSizeQuantities[product.id] || {});
          const hasItems = qty > 0;

          return (
            <button
              key={product.id}
              onClick={() => !disabled && onSelect(product.id)}
              disabled={disabled}
              className={`relative flex-shrink-0 w-[calc(33.333%-8px)] min-w-[100px] max-w-[160px] rounded-xl border-2 transition-all duration-200 overflow-hidden ${
                isActive
                  ? 'border-blue-500 shadow-lg shadow-blue-500/20 bg-white dark:bg-slate-800'
                  : hasItems
                    ? 'border-emerald-500/50 bg-white dark:bg-slate-800/80 hover:border-emerald-500'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-600'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-[0.97]'}`}
              aria-label={`Select ${product.name}`}
              aria-pressed={isActive}
            >
              {hasItems && (
                <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-0.5 bg-blue-500 text-white px-1.5 py-0.5 rounded-full text-[10px] font-bold shadow-md">
                  <Check className="w-2.5 h-2.5" />
                  {qty}
                </div>
              )}

              <div className="aspect-[4/3] overflow-hidden bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center p-2">
                <OptimizedImage
                  src={product.image_url || ''}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="px-2 py-2 text-center">
                <p className={`text-xs font-semibold truncate ${
                  isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'
                }`}>
                  {product.name}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                  ${product.base_price.toFixed(2)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {canScrollRight && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 dark:bg-slate-700/90 shadow-lg flex items-center justify-center hover:bg-white dark:hover:bg-slate-600 transition-colors"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-4 h-4 text-slate-700 dark:text-slate-200" />
        </button>
      )}
    </div>
  );
});

interface SizeGridProps {
  product: Product;
  sizes: Size[];
  sizeQuantities: SizeQuantities;
  onSizeQuantitiesChange: (productId: string, sizeQuantities: SizeQuantities) => void;
  printSurcharge: number;
  colorAdjustment: number;
  onNavigateToColor?: () => void;
  disabled?: boolean;
}

const SizeGrid = memo(function SizeGrid({
  product,
  sizes,
  sizeQuantities,
  onSizeQuantitiesChange,
  printSurcharge,
  colorAdjustment,
  onNavigateToColor,
  disabled,
}: SizeGridProps) {
  const totalQuantity = calculateTotalQuantity(sizeQuantities);
  const remainingCapacity = MAX_TOTAL_PER_PRODUCT - totalQuantity;
  const hasQuantities = totalQuantity > 0;

  const sizeSurcharge = calculateWeightedSizeSurcharge(sizeQuantities, sizes);
  const estimatedSubtotal = totalQuantity * (product.base_price + printSurcharge + colorAdjustment) + sizeSurcharge;

  const handleIncrement = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current >= MAX_PER_SIZE || remainingCapacity <= 0) return;

    if (current === 0) {
      const size = sizes.find(s => s.name === sizeName);
      const surcharge = size?.surcharge || 0;
      const unitPrice = product.base_price + printSurcharge + colorAdjustment + surcharge;
      trackViewContentForGarment({ productId: product.id, productName: product.name, unitPrice, currency: 'USD', size: sizeName });
      trackSelectGarment({ productId: product.id, productName: product.name, size: sizeName, unitPrice, currency: 'USD' });
    }

    onSizeQuantitiesChange(product.id, { ...sizeQuantities, [sizeName]: current + 1 });
  };

  const handleDecrement = (sizeName: string) => {
    if (disabled) return;
    const current = sizeQuantities[sizeName] || 0;
    if (current <= 0) return;
    onSizeQuantitiesChange(product.id, { ...sizeQuantities, [sizeName]: current - 1 });
  };

  const handleInputChange = (sizeName: string, value: string) => {
    if (disabled) return;
    const numValue = parseInt(value) || 0;
    const current = sizeQuantities[sizeName] || 0;
    const maxAllowed = Math.min(MAX_PER_SIZE, current + remainingCapacity);
    const clampedValue = Math.max(0, Math.min(numValue, maxAllowed));

    if (current === 0 && clampedValue > 0) {
      const size = sizes.find(s => s.name === sizeName);
      const surcharge = size?.surcharge || 0;
      const unitPrice = product.base_price + printSurcharge + colorAdjustment + surcharge;
      trackViewContentForGarment({ productId: product.id, productName: product.name, unitPrice, currency: 'USD', size: sizeName });
      trackSelectGarment({ productId: product.id, productName: product.name, size: sizeName, unitPrice, currency: 'USD' });
    }

    onSizeQuantitiesChange(product.id, { ...sizeQuantities, [sizeName]: clampedValue });
  };

  const isOneSize = !product.has_sizes;
  const oneSizeQty = isOneSize ? (sizeQuantities[ONE_SIZE_KEY] || 0) : 0;
  const oneSizeCanIncrement = isOneSize && oneSizeQty < MAX_PER_SIZE && remainingCapacity > 0;

  return (
    <div className="animate-fade-in">
      <div className="text-center mb-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {product.name}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {FABRIC_SPECS[product.name] || ''}
        </p>
      </div>

      {hasQuantities && (
        <div className="flex items-center justify-center gap-3 mb-4">
          <button
            onClick={onNavigateToColor}
            className="flex items-center gap-1.5 bg-blue-500 text-white px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg hover:bg-blue-600 transition-colors cursor-pointer"
            aria-label="Go to color selection"
          >
            <Check className="w-3.5 h-3.5" />
            {totalQuantity} item{totalQuantity > 1 ? 's' : ''}
          </button>
          <span className="bg-slate-900/90 dark:bg-slate-700/90 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg">
            ${estimatedSubtotal.toFixed(2)}
          </span>
        </div>
      )}

      {isOneSize ? (
        <div className="flex flex-col items-center gap-3">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Quantity</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleDecrement(ONE_SIZE_KEY)}
              disabled={disabled || oneSizeQty <= 0}
              className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-90"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4 text-slate-700 dark:text-slate-100" />
            </button>

            <div className="w-14 h-10 rounded-xl bg-slate-100 dark:bg-slate-700 border-2 border-slate-200 dark:border-slate-600 flex items-center justify-center">
              <input
                type="number"
                min="0"
                max={Math.min(MAX_PER_SIZE, oneSizeQty + remainingCapacity)}
                value={oneSizeQty}
                onChange={(e) => handleInputChange(ONE_SIZE_KEY, e.target.value)}
                disabled={disabled}
                className="w-full h-full text-center text-lg font-bold bg-transparent text-slate-900 dark:text-white border-none focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                aria-label="Quantity"
              />
            </div>

            <button
              onClick={() => handleIncrement(ONE_SIZE_KEY)}
              disabled={disabled || !oneSizeCanIncrement}
              className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-90"
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4 text-slate-700 dark:text-slate-100" />
            </button>
          </div>
          <p className="text-[10px] text-slate-400 dark:text-slate-500">
            ${product.base_price.toFixed(2)} each
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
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
                      onClick={(e) => { e.stopPropagation(); handleDecrement(size.name); }}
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
                      onClick={(e) => { e.stopPropagation(); handleIncrement(size.name); }}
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

          <div className="mt-3 text-center">
            <a
              href="/size-guide"
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 underline underline-offset-2 transition-colors"
            >
              Need help with sizing?
            </a>
          </div>
        </>
      )}
    </div>
  );
});
