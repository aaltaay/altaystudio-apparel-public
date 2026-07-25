import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingCart } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { CheckoutContent } from '../components/checkout';

interface CheckoutPageProps {
  onCheckout: () => void;
  isCheckoutLoading?: boolean;
  onPayLater?: () => Promise<void>;
  isPayLaterLoading?: boolean;
}

export function CheckoutPage({ onCheckout, isCheckoutLoading = false, onPayLater, isPayLaterLoading = false }: CheckoutPageProps) {
  const navigate = useNavigate();
  const { cart } = useCart();

  if (cart.length === 0) {
    return (
      <div
        className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300"
        data-ai-page="checkout"
        data-ai-state="empty-cart"
      >
        <div className="max-w-4xl mx-auto px-4 py-12">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-8 transition-colors"
            data-ai-action="return-to-shop"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Shop</span>
          </button>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm p-12 text-center">
            <ShoppingCart className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">Your Cart is Empty</h1>
            <p className="text-slate-600 dark:text-slate-400 mb-6">Add some items to your cart to proceed with checkout.</p>
            <button
              onClick={() => navigate('/')}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              data-ai-action="start-shopping"
            >
              Start Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300"
      data-ai-page="checkout"
      data-ai-state="has-items"
      data-ai-cart-items={cart.length}
    >
      <div className="max-w-6xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 mb-6 transition-colors"
          data-ai-action="return-to-shop"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Continue Shopping</span>
        </button>

        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-8">Checkout</h1>

        <CheckoutContent
          onCheckout={onCheckout}
          isCheckoutLoading={isCheckoutLoading}
          onPayLater={onPayLater}
          isPayLaterLoading={isPayLaterLoading}
          variant="page"
        />
      </div>
    </div>
  );
}
