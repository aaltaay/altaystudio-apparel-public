import { ShoppingCart } from 'lucide-react';

interface CheckoutButtonProps {
  onClick: () => void;
  disabled: boolean;
  onNavigateToRefund?: () => void;
}

export function CheckoutButton({ onClick, disabled, onNavigateToRefund }: CheckoutButtonProps) {
  const handleTermsClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onNavigateToRefund) {
      onNavigateToRefund();
    }
  };

  // Hide button when disabled - only show when ready
  if (disabled) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 py-4 sm:py-6 px-2 sm:px-4 z-40 animate-fade-in">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={onClick}
          className="w-full py-5 rounded-xl font-bold text-lg flex flex-col items-center justify-center gap-1 transition-all transform bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]"
          aria-label="Add configured item to cart"
        >
          <span className="flex items-center gap-3">
            <ShoppingCart className="w-6 h-6" aria-hidden="true" />
            Add to Cart
          </span>
          <span className="text-xs font-normal text-white/80">
            Risk-free. 100% happiness guaranteed.{' '}
            <span
              onClick={handleTermsClick}
              className="underline underline-offset-2 cursor-pointer hover:text-white"
              role="link"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTermsClick(e as unknown as React.MouseEvent);
                }
              }}
            >
              See terms.
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
