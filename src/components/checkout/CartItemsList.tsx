import { CartItem, Color } from '../../lib/supabase';
import { FreeShippingProgress } from '../FreeShippingProgress';
import { CartItemCard } from '../CartItemCard';
import { DeliveryMethod } from '../../context/CartContext';
import { ShoppingCart } from 'lucide-react';

interface CartItemsListProps {
  cart: CartItem[];
  colors: Color[];
  subtotal: number;
  deliveryMethod: DeliveryMethod;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onUpdateSizeQuantity: (id: string, sizeName: string, quantity: number) => void;
  onUpdateColor: (id: string, color: Color) => void;
  onUpdateProductQuantity: (id: string, productId: string, sizeName: string, quantity: number) => void;
  onRemove: (id: string) => void;
  variant?: 'drawer' | 'page';
}

export function CartItemsList({
  cart,
  colors,
  subtotal,
  deliveryMethod,
  onUpdateQuantity,
  onUpdateSizeQuantity,
  onUpdateColor,
  onUpdateProductQuantity,
  onRemove,
  variant = 'drawer'
}: CartItemsListProps) {
  if (cart.length === 0) {
    return (
      <div className="text-center py-12">
        <ShoppingCart className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4 transition-colors duration-300" aria-hidden="true" />
        <p className="text-slate-700 dark:text-slate-300 text-base transition-colors duration-300">Your cart is empty</p>
      </div>
    );
  }

  return (
    <>
      <FreeShippingProgress subtotal={subtotal} deliveryMethod={deliveryMethod} />
      <div className={`space-y-3 ${variant === 'page' ? 'mt-4' : ''}`}>
        {cart.map((item) => (
          <CartItemCard
            key={item.id}
            item={item}
            colors={colors}
            onUpdateQuantity={onUpdateQuantity}
            onUpdateSizeQuantity={onUpdateSizeQuantity}
            onUpdateColor={onUpdateColor}
            onUpdateProductQuantity={onUpdateProductQuantity}
            onRemove={onRemove}
          />
        ))}
      </div>
    </>
  );
}
