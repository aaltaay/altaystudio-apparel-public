import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { CartItem, Color, calculateCartItemQuantity } from '../lib/supabase';
import { saveCartSnapshot, loadCartSnapshot, clearCartSnapshot } from '../lib/cart-storage';
import { restoreCartItemArtwork } from '../lib/artwork-storage';
import { trackEvent, trackApplyCoupon, ViewCartParams, RemoveFromCartParams, UpdateQuantityParams } from '../lib/analytics';

export type DeliveryMethod = 'pickup' | 'shipping' | null;
export type PickupLocation = 'demo-city';
export type CouponDiscountType = 'free' | 'percent' | null;

export interface ShippingAddress {
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
}

export const SHIPPING_CONFIG = {
  FREE_SHIPPING_THRESHOLD: 100,
  STANDARD_SHIPPING_FEE: 10.99,
};

const COUPON_STORAGE_KEY = 'altay_studio_coupon';
const PROMO_COUPON_STORAGE_KEY = 'altay_studio_promo';

export function calculateShippingCost(subtotal: number, deliveryMethod: DeliveryMethod, hasFreeCoupon: boolean = false): number {
  if (hasFreeCoupon) {
    return 0;
  }

  if (deliveryMethod === 'pickup') {
    return 0;
  }

  if (subtotal >= SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD) {
    return 0;
  }

  return SHIPPING_CONFIG.STANDARD_SHIPPING_FEE;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updateItemSizeQuantity: (id: string, sizeName: string, quantity: number) => void;
  updateCartItemColor: (id: string, color: Color) => void;
  updateCartItemProductQuantity: (id: string, productId: string, sizeName: string, quantity: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  deliveryMethod: DeliveryMethod;
  setDeliveryMethod: (method: DeliveryMethod) => void;
  pickupLocation: PickupLocation | null;
  setPickupLocation: (location: PickupLocation | null) => void;
  appliedCoupon: string | null;
  couponDiscountType: CouponDiscountType;
  couponDiscountPercent: number | null;
  couponApplicableProducts: string[] | null;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  applyPromoCoupon: (email: string, source?: string) => Promise<{ success: boolean; message: string; isExisting?: boolean }>;
  removeCoupon: () => void;
  shippingAddress: ShippingAddress | null;
  setShippingAddress: (address: ShippingAddress | null) => void;
  customerEmail: string | null;
  setCustomerEmail: (email: string | null) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  // Load cart synchronously on initialization (exactly like ThemeContext)
  const [cart, setCart] = useState<CartItem[]>(() => {
    const snapshot = loadCartSnapshot();
    return snapshot.items;
  });

  const [deliveryMethod, setDeliveryMethodState] = useState<DeliveryMethod>(() => {
    const snapshot = loadCartSnapshot();
    return snapshot.deliveryMethod;
  });

  const [pickupLocation, setPickupLocationState] = useState<PickupLocation | null>(() => {
    const snapshot = loadCartSnapshot();
    return snapshot.pickupLocation;
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.code || null;
      }
    } catch {
      // ignore parsing errors
    }
    return null;
  });

  const [couponDiscountType, setCouponDiscountType] = useState<CouponDiscountType>(() => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.discountType || null;
      }
      const promo = localStorage.getItem(PROMO_COUPON_STORAGE_KEY);
      if (promo) {
        const parsed = JSON.parse(promo);
        return parsed.discountType || null;
      }
    } catch {
      // ignore parsing errors
    }
    return null;
  });

  const [couponDiscountPercent, setCouponDiscountPercent] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.discountPercent || null;
      }
      const promo = localStorage.getItem(PROMO_COUPON_STORAGE_KEY);
      if (promo) {
        const parsed = JSON.parse(promo);
        return parsed.discountPercent || null;
      }
    } catch {
      // ignore parsing errors
    }
    return null;
  });

  const [couponApplicableProducts, setCouponApplicableProducts] = useState<string[] | null>(() => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.applicableProducts || null;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const [shippingAddress, setShippingAddressState] = useState<ShippingAddress | null>(null);
  const [customerEmail, setCustomerEmailState] = useState<string | null>(null);

  // Restore artwork signed URLs for uploaded files on mount
  useEffect(() => {
    const restoreArtwork = async () => {
      const snapshot = loadCartSnapshot();
      if (snapshot.items.length === 0) {
        console.log('art.restore ok | items_with_art:0 | snapshot:none');
        return;
      }

      let itemsWithArt = 0;
      const restoredItems = await Promise.all(
        snapshot.items.map(async (item) => {
          // Check if item has artwork
          if (item.artwork && item.artwork.length > 0) {
            // Count items with any artwork (preview URLs or storage paths)
            itemsWithArt++;

            // Check if artwork has been uploaded to storage (has storagePath)
            const hasStoragePaths = item.artwork.some(
              (art: any) => art.storagePath && typeof art.storagePath === 'string'
            );

            if (hasStoragePaths) {
              // Artwork was uploaded - restore fresh signed URLs from storage
              const restoredArtwork = await restoreCartItemArtwork(
                item.artwork.filter((art: any) => art.storagePath) as any
              );
              return { ...item, artwork: restoredArtwork };
            }
          }
          // No artwork, or artwork has preview URLs only (not uploaded yet) - keep as-is
          return item;
        })
      );

      const timestamp = snapshot.timestamp ? new Date(snapshot.timestamp).toLocaleString() : 'unknown';
      console.log(`art.restore ok | items_with_art:${itemsWithArt} | snapshot:${timestamp}`);

      // Only update cart if we actually restored something
      setCart(restoredItems);
    };

    restoreArtwork();
  }, []);

  // Save snapshot whenever cart or delivery preferences change
  useEffect(() => {
    saveCartSnapshot(cart, deliveryMethod, pickupLocation);
  }, [cart, deliveryMethod, pickupLocation]);

  const addToCart = (item: CartItem) => {
    setCart((prev) => [...prev, item]);
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string) => {
    const itemToRemove = cart.find(item => item.id === id);
    if (itemToRemove) {
      const cartSubtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const params: RemoveFromCartParams = {
        product_type: itemToRemove.productType,
        print_type: itemToRemove.printType,
        color: itemToRemove.color,
        size: itemToRemove.size,
        quantity: itemToRemove.quantity,
        price: itemToRemove.price,
        cart_subtotal: cartSubtotal - (itemToRemove.price * itemToRemove.quantity),
      };
      trackEvent('remove_from_cart', params);
    }
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) return;
    const itemToUpdate = cart.find(item => item.id === id);
    if (itemToUpdate && itemToUpdate.quantity !== quantity) {
      const cartSubtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const params: UpdateQuantityParams = {
        product_type: itemToUpdate.productType,
        print_type: itemToUpdate.printType,
        previous_quantity: itemToUpdate.quantity,
        new_quantity: quantity,
        cart_subtotal: cartSubtotal - (itemToUpdate.price * itemToUpdate.quantity) + (itemToUpdate.price * quantity),
      };
      trackEvent('update_quantity', params);
    }
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  };

  const updateItemSizeQuantity = (id: string, sizeName: string, quantity: number) => {
    setCart((prev) => {
      return prev.map((item) => {
        if (item.id !== id) return item;

        if (item.productBreakdown && item.productBreakdown.length > 0) {
          return item;
        }

        if (!item.sizeQuantities) return item;

        const updatedSizeQuantities = item.sizeQuantities.map((sq) =>
          sq.size === sizeName ? { ...sq, quantity: Math.max(0, quantity) } : sq
        );

        const hasAnyQuantity = updatedSizeQuantities.some(sq => sq.quantity > 0);
        if (!hasAnyQuantity) {
          return null;
        }

        const newTotalQuantity = updatedSizeQuantities.reduce((sum, sq) => sum + sq.quantity, 0);
        const totalSizeSurcharge = updatedSizeQuantities.reduce((sum, sq) => sum + sq.surcharge * sq.quantity, 0);
        const avgSizeSurcharge = newTotalQuantity > 0 ? totalSizeSurcharge / newTotalQuantity : 0;

        const originalTotalSizeSurcharge = item.sizeQuantities.reduce((sum, sq) => sum + sq.surcharge * sq.quantity, 0);
        const basePriceWithoutSizeSurcharge = item.price - (item.quantity > 0 ? originalTotalSizeSurcharge / item.quantity : 0);
        const newAvgPrice = basePriceWithoutSizeSurcharge + avgSizeSurcharge;

        const newSizeDisplay = updatedSizeQuantities
          .filter(sq => sq.quantity > 0)
          .map((sq) => `${sq.size}(${sq.quantity})`)
          .join(', ');

        return {
          ...item,
          sizeQuantities: updatedSizeQuantities,
          quantity: newTotalQuantity,
          price: newAvgPrice,
          size: newSizeDisplay,
        };
      }).filter((item): item is CartItem => item !== null);
    });
  };

  const updateCartItemColor = (id: string, color: Color) => {
    setCart((prev) => {
      return prev.map((item) => {
        if (item.id !== id) return item;

        return {
          ...item,
          color: color.name,
          colorHex: color.hex_code,
          colorAdjustment: color.price_adjustment,
        };
      });
    });
  };

  const updateCartItemProductQuantity = (id: string, productId: string, sizeName: string, quantity: number) => {
    setCart((prev) => {
      return prev.map((item) => {
        if (item.id !== id || !item.productBreakdown) return item;

        const updatedBreakdown = item.productBreakdown.map((product) => {
          if (product.productId !== productId) return product;

          const updatedSizes = product.sizeQuantities.map((sq) =>
            sq.size === sizeName ? { ...sq, quantity: Math.max(0, quantity) } : sq
          );

          return { ...product, sizeQuantities: updatedSizes };
        });

        const hasAnyQuantity = updatedBreakdown.some(
          product => product.sizeQuantities.some(sq => sq.quantity > 0)
        );

        if (!hasAnyQuantity) {
          return null;
        }

        const updatedItem = { ...item, productBreakdown: updatedBreakdown };
        updatedItem.quantity = calculateCartItemQuantity(updatedItem);

        return updatedItem;
      }).filter((item): item is CartItem => item !== null);
    });
  };

  const clearCart = () => {
    setCart([]);
    setDeliveryMethodState(null);
    clearCartSnapshot();
    setAppliedCoupon(null);
    setCouponDiscountType(null);
    setCouponDiscountPercent(null);
    setCouponApplicableProducts(null);
    setShippingAddressState(null);
    setCustomerEmailState(null);
    localStorage.removeItem(COUPON_STORAGE_KEY);
    localStorage.removeItem(PROMO_COUPON_STORAGE_KEY);
  };

  const applyCoupon = async (code: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/validate-coupon`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ code }),
      });

      const data = await response.json();

      if (data.valid) {
        setAppliedCoupon(code.toUpperCase());
        setCouponDiscountType(data.discountType);
        setCouponDiscountPercent(data.discountPercent || null);
        setCouponApplicableProducts(data.applicableProducts || null);
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify({
          code: code.toUpperCase(),
          discountType: data.discountType,
          discountPercent: data.discountPercent || null,
          applicableProducts: data.applicableProducts || null,
        }));
        trackApplyCoupon(code.toUpperCase(), data.discountType || 'unknown');
        return { success: true, message: data.message };
      }

      return { success: false, message: data.message };
    } catch (error) {
      console.error('Error validating coupon:', error);
      return { success: false, message: 'An error occurred. Please try again.' };
    }
  };

  const applyPromoCoupon = async (email: string, source: string = 'popup'): Promise<{ success: boolean; message: string; isExisting?: boolean }> => {
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/promo-coupon`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ email, source }),
      });

      const data = await response.json();

      if (data.success && data.couponCode) {
        setAppliedCoupon(data.couponCode);
        setCouponDiscountType('percent');
        setCouponDiscountPercent(data.discountPercent || 40);
        localStorage.setItem(PROMO_COUPON_STORAGE_KEY, JSON.stringify({
          code: data.couponCode,
          email: email.toLowerCase(),
          discountType: 'percent',
          discountPercent: data.discountPercent || 40,
          expiresAt: data.expiresAt,
        }));
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify({
          code: data.couponCode,
          discountType: 'percent',
          discountPercent: data.discountPercent || 40,
        }));
        trackApplyCoupon(data.couponCode, 'percent');
        return { success: true, message: data.message, isExisting: data.isExisting };
      }

      return { success: false, message: data.message };
    } catch (error) {
      console.error('Error applying promo coupon:', error);
      return { success: false, message: 'An error occurred. Please try again.' };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscountType(null);
    setCouponDiscountPercent(null);
    setCouponApplicableProducts(null);
    localStorage.removeItem(COUPON_STORAGE_KEY);
    localStorage.removeItem(PROMO_COUPON_STORAGE_KEY);
  };

  const setShippingAddress = (address: ShippingAddress | null) => {
    setShippingAddressState(address);
  };

  const setCustomerEmail = (email: string | null) => {
    setCustomerEmailState(email);
  };

  const setDeliveryMethod = (method: DeliveryMethod) => {
    setDeliveryMethodState(method);
  };

  const setPickupLocation = (location: PickupLocation | null) => {
    setPickupLocationState(location);
  };

  const openCart = () => {
    if (!isCartOpen && cart.length > 0) {
      const cartSubtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const hasPrintedItems = cart.some(item => item.printType !== 'Blank');
      const params: ViewCartParams = {
        item_count: cart.length,
        cart_subtotal: cartSubtotal,
        has_printed_items: hasPrintedItems,
        delivery_method: deliveryMethod,
        items_with_artwork: cart.filter(item => item.artwork && item.artwork.length > 0).length,
        currency: 'USD',
      };
      trackEvent('view_cart', params);
    }
    setIsCartOpen(true);
  };
  const closeCart = () => setIsCartOpen(false);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateItemSizeQuantity,
        updateCartItemColor,
        updateCartItemProductQuantity,
        clearCart,
        isCartOpen,
        openCart,
        closeCart,
        deliveryMethod,
        setDeliveryMethod,
        pickupLocation,
        setPickupLocation,
        appliedCoupon,
        couponDiscountType,
        couponDiscountPercent,
        couponApplicableProducts,
        applyCoupon,
        applyPromoCoupon,
        removeCoupon,
        shippingAddress,
        setShippingAddress,
        customerEmail,
        setCustomerEmail,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
