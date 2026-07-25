import { useState } from 'react';
import { Trash2, ChevronDown, Minus, Plus, Check } from 'lucide-react';
import { CartItem, Color, calculateCartItemQuantity } from '../lib/supabase';
import { ProgressivePricingBar } from './ProgressivePricingBar';
import { calculateItemUnitDiscount, getDiscountPercent } from '../lib/progressive-pricing';
import { OptimizedImage } from './OptimizedImage';

interface CartItemCardProps {
  item: CartItem;
  colors: Color[];
  onUpdateQuantity: (id: string, quantity: number) => void;
  onUpdateSizeQuantity: (id: string, sizeName: string, quantity: number) => void;
  onUpdateColor: (id: string, color: Color) => void;
  onUpdateProductQuantity: (id: string, productId: string, sizeName: string, quantity: number) => void;
  onRemove: (id: string) => void;
}

export function CartItemCard({
  item,
  colors,
  onUpdateSizeQuantity,
  onUpdateColor,
  onUpdateProductQuantity,
  onRemove
}: CartItemCardProps) {
  const [expandedProducts, setExpandedProducts] = useState<Record<string, boolean>>(() => {
    if (item.productBreakdown && item.productBreakdown.length > 0) {
      const initial: Record<string, boolean> = {};
      item.productBreakdown.forEach(p => {
        const hasQty = p.sizeQuantities.some(sq => sq.quantity > 0);
        initial[p.productId] = hasQty;
      });
      return initial;
    }
    return {};
  });
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);

  const hasProductBreakdown = item.productBreakdown && item.productBreakdown.length > 0;
  const isCustomPrinted = (item.artwork && item.artwork.length > 0) || (item.artworkFiles && item.artworkFiles.length > 0);
  const isStoreItem = item.orderType === 'store';

  const totalQuantity = hasProductBreakdown
    ? calculateCartItemQuantity(item)
    : item.quantity;

  const discountPercent = isCustomPrinted ? getDiscountPercent(totalQuantity) : 0;

  const { lineTotal, minBasePrice, maxBasePrice, actualTotalSavings } = hasProductBreakdown
    ? (() => {
        let total = 0;
        let savings = 0;
        let minPrice = Infinity;
        let maxPrice = 0;
        for (const product of item.productBreakdown!) {
          const productDiscount = isCustomPrinted
            ? calculateItemUnitDiscount(item, product.basePrice, totalQuantity)
            : 0;
          if (product.basePrice < minPrice) minPrice = product.basePrice;
          if (product.basePrice > maxPrice) maxPrice = product.basePrice;
          for (const sq of product.sizeQuantities) {
            if (sq.quantity > 0) {
              const unitPrice = product.basePrice + item.printSurcharge + item.colorAdjustment + sq.surcharge - productDiscount;
              total += unitPrice * sq.quantity;
              savings += productDiscount * sq.quantity;
            }
          }
        }
        return {
          lineTotal: total,
          minBasePrice: minPrice === Infinity ? item.price : minPrice,
          maxBasePrice: maxPrice === 0 ? item.price : maxPrice,
          actualTotalSavings: savings,
        };
      })()
    : (() => {
        const basePrice = item.price;
        const progressiveDiscount = isCustomPrinted ? calculateItemUnitDiscount(item, basePrice, totalQuantity) : 0;
        if (item.sizeQuantities && item.sizeQuantities.length > 0) {
          const totalSizeSurcharge = item.sizeQuantities.reduce((sum, sq) => sum + sq.surcharge * sq.quantity, 0);
          const avgSizeSurcharge = item.quantity > 0 ? totalSizeSurcharge / item.quantity : 0;
          const basePricePerItem = basePrice - avgSizeSurcharge - progressiveDiscount;
          const total = item.sizeQuantities.reduce((sum, sq) => sum + (basePricePerItem + sq.surcharge) * sq.quantity, 0);
          return {
            lineTotal: total,
            minBasePrice: basePrice,
            maxBasePrice: basePrice,
            actualTotalSavings: progressiveDiscount * item.quantity,
          };
        }
        return {
          lineTotal: (basePrice - progressiveDiscount) * item.quantity,
          minBasePrice: basePrice,
          maxBasePrice: basePrice,
          actualTotalSavings: progressiveDiscount * item.quantity,
        };
      })();

  const toggleProduct = (productId: string) => {
    setExpandedProducts(prev => ({ ...prev, [productId]: !prev[productId] }));
  };

  const artworkPreview = item.artwork?.[0]?.url || item.artwork?.[0]?.preview;

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-800 transition-colors duration-300">
      <div className="flex justify-between items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-600">
        <div className="flex items-center gap-2 min-w-0">
          {artworkPreview && (
            <div className="w-10 h-10 rounded-lg overflow-hidden bg-white dark:bg-slate-800 flex-shrink-0 border border-slate-200 dark:border-slate-600">
              <OptimizedImage
                src={artworkPreview}
                alt="Artwork"
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 transition-colors duration-300 truncate">
              {item.printType}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Artwork Location
            </p>
          </div>
        </div>
        <button
          onClick={() => onRemove(item.id)}
          className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors duration-300 flex-shrink-0"
          aria-label={`Remove order from cart`}
        >
          <Trash2 className="w-4 h-4 text-red-600 dark:text-red-400" aria-hidden="true" />
        </button>
      </div>

      <div className="p-3 space-y-3">
        {isCustomPrinted && totalQuantity > 0 && (
          item.bundleDiscountPercent && item.bundleDiscountPercent > discountPercent ? (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                🎁 Set discount — {item.bundleDiscountPercent}% off
              </span>
              <span className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                You save ${actualTotalSavings.toFixed(2)}
              </span>
            </div>
          ) : (
            <ProgressivePricingBar
              quantity={totalQuantity}
              basePrice={minBasePrice}
              minPrice={minBasePrice}
              maxPrice={maxBasePrice}
              actualTotalSavings={actualTotalSavings}
            />
          )
        )}

        {!isStoreItem && (
          <div>
            <button
              onClick={() => setIsColorPickerOpen(!isColorPickerOpen)}
              className="w-full flex items-center justify-between py-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Color:</span>
                <div className="flex items-center gap-1.5">
                  <div
                    className="w-5 h-5 rounded-full border-2 border-white dark:border-slate-600 shadow-sm"
                    style={{ backgroundColor: item.colorHex || '#000' }}
                  />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.color}
                  </span>
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isColorPickerOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <div className={`overflow-hidden transition-all duration-200 ${isColorPickerOpen ? 'max-h-24 opacity-100 mt-2' : 'max-h-0 opacity-0'}`}>
              <div className="flex flex-wrap gap-2">
                {colors.map(color => (
                  <button
                    key={color.id}
                    onClick={() => {
                      onUpdateColor(item.id, color);
                      setIsColorPickerOpen(false);
                    }}
                    className={`relative w-7 h-7 rounded-full border-2 transition-all duration-150 ${
                      item.color === color.name
                        ? 'border-blue-500 scale-110'
                        : 'border-slate-200 dark:border-slate-600 hover:scale-105'
                    }`}
                    style={{ backgroundColor: color.hex_code }}
                    title={color.name}
                  >
                    {item.color === color.name && (
                      <Check className="absolute inset-0 m-auto w-4 h-4 text-white drop-shadow" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {hasProductBreakdown ? (
          <div className="space-y-2">
            {item.productBreakdown!.filter(product => product.sizeQuantities.some(sq => sq.quantity > 0)).map(product => {
              const productQty = product.sizeQuantities.reduce((sum, sq) => sum + sq.quantity, 0);
              const isExpanded = expandedProducts[product.productId];

              return (
                <div key={product.productId} className="border border-slate-200 dark:border-slate-600 rounded-lg overflow-hidden">
                  <button
                    onClick={() => toggleProduct(product.productId)}
                    className="w-full flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-700/30 hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {product.imageUrl && (
                        <div className="w-8 h-8 rounded overflow-hidden bg-white dark:bg-slate-800 flex-shrink-0">
                          <OptimizedImage
                            src={product.imageUrl}
                            alt={product.productName}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      <div className="text-left">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {product.productName}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 ml-1.5">
                          ${product.basePrice.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {productQty > 0 && (
                        <span className="text-[10px] font-bold bg-blue-500 text-white px-1.5 py-0.5 rounded-full">
                          {productQty}
                        </span>
                      )}
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </button>

                  <div className={`overflow-hidden transition-all duration-200 ${isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                    {product.sizeQuantities.length === 1 && product.sizeQuantities[0].size === 'One Size' ? (
                      <div className="p-2 flex items-center justify-center gap-2">
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">Qty:</span>
                        <button
                          onClick={() => onUpdateProductQuantity(item.id, product.productId, 'One Size', product.sizeQuantities[0].quantity - 1)}
                          disabled={product.sizeQuantities[0].quantity <= 0}
                          className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-500 hover:bg-slate-300 dark:hover:bg-slate-400 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-95"
                        >
                          <Minus className="w-3 h-3 text-slate-600 dark:text-slate-200" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold text-slate-900 dark:text-white">
                          {product.sizeQuantities[0].quantity}
                        </span>
                        <button
                          onClick={() => onUpdateProductQuantity(item.id, product.productId, 'One Size', product.sizeQuantities[0].quantity + 1)}
                          className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-500 hover:bg-slate-300 dark:hover:bg-slate-400 flex items-center justify-center transition-all active:scale-95"
                        >
                          <Plus className="w-3 h-3 text-slate-600 dark:text-slate-200" />
                        </button>
                      </div>
                    ) : (
                      <div className="p-2 grid grid-cols-4 gap-1.5">
                        {product.sizeQuantities.map(sq => {
                          const hasQty = sq.quantity > 0;
                          return (
                            <div
                              key={sq.size}
                              className={`flex flex-col items-center p-1.5 rounded-lg transition-all ${
                                hasQty
                                  ? 'bg-blue-50 dark:bg-slate-600 border border-blue-400 dark:border-blue-500'
                                  : 'bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600'
                              }`}
                            >
                              <span className={`text-[10px] font-semibold ${hasQty ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'}`}>
                                {sq.size}
                              </span>
                              <span className={`text-[8px] ${sq.surcharge > 0 ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}>
                                +${sq.surcharge}
                              </span>
                              <div className="flex items-center gap-0.5 mt-1">
                                <button
                                  onClick={() => onUpdateProductQuantity(item.id, product.productId, sq.size, sq.quantity - 1)}
                                  disabled={sq.quantity <= 0}
                                  className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-500 hover:bg-slate-300 dark:hover:bg-slate-400 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-95"
                                >
                                  <Minus className="w-2.5 h-2.5 text-slate-600 dark:text-slate-200" />
                                </button>
                                <span className={`w-5 text-center text-xs font-bold ${hasQty ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}`}>
                                  {sq.quantity}
                                </span>
                                <button
                                  onClick={() => onUpdateProductQuantity(item.id, product.productId, sq.size, sq.quantity + 1)}
                                  className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-500 hover:bg-slate-300 dark:hover:bg-slate-400 flex items-center justify-center transition-all active:scale-95"
                                >
                                  <Plus className="w-2.5 h-2.5 text-slate-600 dark:text-slate-200" />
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
            })}
          </div>
        ) : (
          <LegacySizeEditor
            item={item}
            onUpdateSizeQuantity={onUpdateSizeQuantity}
          />
        )}
      </div>

      <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/30 border-t border-slate-200 dark:border-slate-600">
        <div className="text-xs text-slate-600 dark:text-slate-400 transition-colors duration-300">
          {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'}
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100 transition-colors duration-300">
            ${lineTotal.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}

interface LegacySizeEditorProps {
  item: CartItem;
  onUpdateSizeQuantity: (id: string, sizeName: string, quantity: number) => void;
}

function LegacySizeEditor({ item, onUpdateSizeQuantity }: LegacySizeEditorProps) {
  const hasSizeBreakdown = item.sizeQuantities && item.sizeQuantities.length > 0;

  if (!hasSizeBreakdown) {
    return (
      <div className="text-xs text-slate-600 dark:text-slate-400 transition-colors duration-300">
        <p>Size: {item.size}</p>
        <p>Quantity: {item.quantity}</p>
      </div>
    );
  }

  const totalSizeSurcharge = item.sizeQuantities!.reduce((sum, sq) => sum + sq.surcharge * sq.quantity, 0);
  const avgSizeSurcharge = item.quantity > 0 ? totalSizeSurcharge / item.quantity : 0;
  const basePricePerItem = item.price - avgSizeSurcharge;

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
        {item.productType}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {item.sizeQuantities!.map(sq => {
          const hasQty = sq.quantity > 0;
          return (
            <div
              key={sq.size}
              className={`flex flex-col items-center p-1.5 rounded-lg transition-all ${
                hasQty
                  ? 'bg-blue-50 dark:bg-slate-600 border border-blue-400 dark:border-blue-500'
                  : 'bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600'
              }`}
            >
              <span className={`text-[10px] font-semibold ${hasQty ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'}`}>
                {sq.size}
              </span>
              <span className={`text-[8px] ${sq.surcharge > 0 ? 'text-blue-500 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`}>
                +${sq.surcharge}
              </span>
              <div className="flex items-center gap-0.5 mt-1">
                <button
                  onClick={() => onUpdateSizeQuantity(item.id, sq.size, sq.quantity - 1)}
                  disabled={sq.quantity <= 0}
                  className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-500 hover:bg-slate-300 dark:hover:bg-slate-400 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-95"
                >
                  <Minus className="w-2.5 h-2.5 text-slate-600 dark:text-slate-200" />
                </button>
                <span className={`w-5 text-center text-xs font-bold ${hasQty ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}`}>
                  {sq.quantity}
                </span>
                <button
                  onClick={() => onUpdateSizeQuantity(item.id, sq.size, sq.quantity + 1)}
                  className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-500 hover:bg-slate-300 dark:hover:bg-slate-400 flex items-center justify-center transition-all active:scale-95"
                >
                  <Plus className="w-2.5 h-2.5 text-slate-600 dark:text-slate-200" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
