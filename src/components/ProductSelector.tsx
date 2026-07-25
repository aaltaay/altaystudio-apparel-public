import { X } from 'lucide-react';
import { Product } from '../lib/supabase';
import { trackEvent, SelectApparelParams } from '../lib/analytics';
import { OptimizedImage } from './OptimizedImage';

interface ProductSelectorProps {
  products: Product[];
  selectedProducts: Product[];
  onToggleProduct: (product: Product) => void;
  onRemoveProduct: (productId: string) => void;
  onClearAll: () => void;
  disabled?: boolean;
}

export function ProductSelector({
  products,
  selectedProducts,
  onToggleProduct,
  onRemoveProduct,
  onClearAll,
  disabled
}: ProductSelectorProps) {
  const getFabricSpec = (productName: string): string => {
    const specs: Record<string, string> = {
      'Short Sleeve': '100% USA Cotton 5.3 oz',
      'Long Sleeve': '100% USA Cotton 5.3 oz',
      'Hoodie': '100% USA Cotton 8.0 oz',

    };
    return specs[productName] || '';
  };

  const isSelected = (productId: string) => selectedProducts.some(p => p.id === productId);

  const handleToggle = (product: Product) => {
    if (disabled) return;

    const params: SelectApparelParams = {
      product_type: product.name,
      base_price: product.base_price,
      fabric_spec: getFabricSpec(product.name),
    };

    trackEvent('select_apparel', params);
    onToggleProduct(product);
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-3 max-w-3xl mx-auto">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 transition-colors duration-300">Choose Your Apparel</h2>
        <p className="text-slate-700 dark:text-slate-300 text-base transition-colors duration-300 mx-auto">
          Select one or more garments for your order. You can add different sizes for each product.
        </p>
        {selectedProducts.length === 0 && (
          <span className="text-sm text-slate-600 dark:text-slate-400 font-medium transition-colors duration-300 block" role="status" aria-live="polite">Select to continue</span>
        )}
      </div>

      {selectedProducts.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-4xl mx-auto">
          {selectedProducts.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-full text-sm font-medium"
            >
              <span>{product.name}</span>
              <button
                onClick={() => onRemoveProduct(product.id)}
                className="p-0.5 hover:bg-blue-100 dark:hover:bg-blue-800/50 rounded-full transition-colors"
                aria-label={`Remove ${product.name}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {selectedProducts.length > 1 && (
            <button
              onClick={onClearAll}
              className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 underline underline-offset-2 transition-colors"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-4 max-w-4xl mx-auto">
        {products.map((product) => {
          const selected = isSelected(product.id);
          return (
            <button
              key={product.id}
              onClick={() => handleToggle(product)}
              disabled={disabled}
              className={`relative group overflow-hidden rounded-xl border-2 transition-all duration-300 w-[calc(50%-0.5rem)] md:w-[calc(33.333%-0.75rem)] ${
                selected
                  ? 'border-blue-500 shadow-lg shadow-blue-500/20 scale-105'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-md'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div className="aspect-square overflow-hidden bg-slate-50 dark:bg-slate-800">
                <OptimizedImage
                  src={product.image_url || ''}
                  alt={`${product.name} - Base price $${product.base_price.toFixed(2)}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  priority
                />
              </div>
              <div className="p-3 bg-white dark:bg-slate-800 transition-colors duration-300 text-center">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-slate-100 transition-colors duration-300">{product.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors duration-300 whitespace-nowrap">{getFabricSpec(product.name)}</p>
                <p className="text-blue-600 dark:text-blue-400 font-medium text-sm transition-colors duration-300">from ${product.base_price.toFixed(2)}</p>
              </div>
              {selected && (
                <>
                  <div className="absolute top-2 right-2 w-7 h-7 bg-blue-500 rounded-full flex items-center justify-center shadow-lg animate-scale-in" aria-hidden="true">
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="sr-only">Selected</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
