import { Package, Palette, Printer, Image, Truck, Check } from 'lucide-react';

interface DraftPreviewData {
  products: Array<{ name: string; sizes: string }>;
  color?: string;
  printType?: string;
  artworkCount: number;
  deliveryMethod: string;
}

interface PricingPreviewData {
  totalQuantity: number;
  subtotal: string;
  volumeDiscount: string;
  volumeDiscountPercent: number;
  discountedSubtotal: string;
  shippingCost: string;
  shippingNote: string;
  total: string;
}

interface DraftPreviewProps {
  draft: DraftPreviewData | null;
  pricing: PricingPreviewData | null;
  readyForCheckout: boolean;
  onCheckout?: () => void;
  isLoading?: boolean;
}

export function DraftPreview({ draft, pricing, readyForCheckout, onCheckout, isLoading }: DraftPreviewProps) {
  if (!draft || draft.products.length === 0) return null;

  return (
    <div className="mx-4 mb-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
      <div className="px-4 py-3 bg-slate-100 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-600">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Order Summary</h3>
      </div>

      <div className="p-4 space-y-3">
        {draft.products.map((product, index) => (
          <div key={index} className="flex items-start gap-3">
            <Package className="w-4 h-4 text-slate-500 dark:text-slate-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">{product.name}</span>
              {product.sizes && (
                <span className="text-slate-600 dark:text-slate-400 ml-1">({product.sizes})</span>
              )}
            </div>
          </div>
        ))}

        {draft.color && (
          <div className="flex items-center gap-3">
            <Palette className="w-4 h-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
            <span className="text-sm text-slate-700 dark:text-slate-300">{draft.color}</span>
          </div>
        )}

        {draft.printType && (
          <div className="flex items-center gap-3">
            <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
            <span className="text-sm text-slate-700 dark:text-slate-300">{draft.printType}</span>
          </div>
        )}

        {draft.artworkCount > 0 && (
          <div className="flex items-center gap-3">
            <Image className="w-4 h-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
            <span className="text-sm text-slate-700 dark:text-slate-300">
              {draft.artworkCount} artwork file{draft.artworkCount > 1 ? 's' : ''} uploaded
            </span>
          </div>
        )}

        {draft.deliveryMethod && (
          <div className="flex items-center gap-3">
            <Truck className="w-4 h-4 text-slate-500 dark:text-slate-400 flex-shrink-0" />
            <span className="text-sm text-slate-700 dark:text-slate-300">
              {draft.deliveryMethod === 'pickup' ? 'Local Pickup' : 'Shipping'}
            </span>
          </div>
        )}
      </div>

      {pricing && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-600 dark:text-slate-400">
              Subtotal ({pricing.totalQuantity} items)
            </span>
            <span className="text-slate-900 dark:text-slate-100">${pricing.subtotal}</span>
          </div>

          {parseFloat(pricing.volumeDiscount) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-emerald-600 dark:text-emerald-400">
                Volume discount ({pricing.volumeDiscountPercent}%)
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">-${pricing.volumeDiscount}</span>
            </div>
          )}

          <div className="flex justify-between text-sm">
            <span className="text-slate-600 dark:text-slate-400">Shipping</span>
            <span className={parseFloat(pricing.shippingCost) === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'}>
              {parseFloat(pricing.shippingCost) === 0 ? 'FREE' : `$${pricing.shippingCost}`}
            </span>
          </div>

          <div className="flex justify-between text-base font-semibold pt-2 border-t border-slate-200 dark:border-slate-600">
            <span className="text-slate-900 dark:text-slate-100">Total</span>
            <span className="text-blue-600 dark:text-blue-400">${pricing.total}</span>
          </div>
        </div>
      )}

      {readyForCheckout && onCheckout && (
        <div className="px-4 pb-4">
          <button
            onClick={onCheckout}
            disabled={isLoading}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Check className="w-5 h-5" />
            Proceed to Checkout
          </button>
        </div>
      )}
    </div>
  );
}
