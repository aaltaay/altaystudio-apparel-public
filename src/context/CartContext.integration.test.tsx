import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { ReactNode } from 'react';
import { CartProvider, useCart } from './CartContext';
import { CartItem } from '../lib/supabase';

vi.mock('../lib/cart-storage', () => ({
  saveCartSnapshot: vi.fn(),
  loadCartSnapshot: vi.fn(() => ({
    items: [],
    deliveryMethod: 'pickup',
    pickupLocation: 'demo-city',
  })),
  clearCartSnapshot: vi.fn(),
}));

vi.mock('../lib/artwork-storage', () => ({
  restoreCartItemArtwork: vi.fn((artwork) => Promise.resolve(artwork)),
}));

vi.mock('../lib/analytics', () => ({
  trackEvent: vi.fn(),
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <CartProvider>{children}</CartProvider>
);

const createMockCartItem = (overrides: Partial<CartItem> = {}): CartItem => ({
  id: `test-item-${Date.now()}`,
  productType: 'T-Shirt',
  printType: 'Screen Print',
  printSurcharge: 0,
  color: 'Black',
  colorHex: '#000000',
  colorAdjustment: 0,
  size: 'M',
  quantity: 1,
  price: 25,
  artwork: [],
  productBreakdown: [],
  ...overrides,
});

describe('CartContext Integration', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('cart operations', () => {
    it('starts with empty cart', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      expect(result.current.cart).toHaveLength(0);
    });

    it('adds item to cart', () => {
      const { result } = renderHook(() => useCart(), { wrapper });
      const item = createMockCartItem();

      act(() => {
        result.current.addToCart(item);
      });

      expect(result.current.cart).toHaveLength(1);
      expect(result.current.cart[0]).toEqual(item);
    });

    it('opens cart when item is added', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      expect(result.current.isCartOpen).toBe(false);

      act(() => {
        result.current.addToCart(createMockCartItem());
      });

      expect(result.current.isCartOpen).toBe(true);
    });

    it('removes item from cart', () => {
      const { result } = renderHook(() => useCart(), { wrapper });
      const item = createMockCartItem();

      act(() => {
        result.current.addToCart(item);
      });

      expect(result.current.cart).toHaveLength(1);

      act(() => {
        result.current.removeFromCart(item.id);
      });

      expect(result.current.cart).toHaveLength(0);
    });

    it('updates item quantity', () => {
      const { result } = renderHook(() => useCart(), { wrapper });
      const item = createMockCartItem();

      act(() => {
        result.current.addToCart(item);
      });

      act(() => {
        result.current.updateQuantity(item.id, 5);
      });

      expect(result.current.cart[0].quantity).toBe(5);
    });

    it('does not update quantity below 1', () => {
      const { result } = renderHook(() => useCart(), { wrapper });
      const item = createMockCartItem({ quantity: 2 });

      act(() => {
        result.current.addToCart(item);
      });

      act(() => {
        result.current.updateQuantity(item.id, 0);
      });

      expect(result.current.cart[0].quantity).toBe(2);
    });

    it('clears entire cart', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      act(() => {
        result.current.addToCart(createMockCartItem());
        result.current.addToCart(createMockCartItem());
      });

      expect(result.current.cart).toHaveLength(2);

      act(() => {
        result.current.clearCart();
      });

      expect(result.current.cart).toHaveLength(0);
    });
  });

  describe('cart drawer', () => {
    it('opens and closes cart drawer', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      expect(result.current.isCartOpen).toBe(false);

      act(() => {
        result.current.addToCart(createMockCartItem());
      });

      act(() => {
        result.current.closeCart();
      });

      expect(result.current.isCartOpen).toBe(false);

      act(() => {
        result.current.openCart();
      });

      expect(result.current.isCartOpen).toBe(true);
    });
  });

  describe('delivery method', () => {
    it('defaults to pickup', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      expect(result.current.deliveryMethod).toBe('pickup');
    });

    it('changes delivery method', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      act(() => {
        result.current.setDeliveryMethod('shipping');
      });

      expect(result.current.deliveryMethod).toBe('shipping');
    });

    it('sets pickup location', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      act(() => {
        result.current.setPickupLocation('demo-city');
      });

      expect(result.current.pickupLocation).toBe('demo-city');
    });
  });

  describe('shipping address', () => {
    it('starts with null shipping address', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      expect(result.current.shippingAddress).toBeNull();
    });

    it('sets shipping address', () => {
      const { result } = renderHook(() => useCart(), { wrapper });
      const address = {
        name: 'John Doe',
        phone: '555-1234',
        line1: '123 Main St',
        city: 'Demo City',
        state: 'NC',
        postalCode: '12345',
      };

      act(() => {
        result.current.setShippingAddress(address);
      });

      expect(result.current.shippingAddress).toEqual(address);
    });
  });

  describe('customer email', () => {
    it('starts with null email', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      expect(result.current.customerEmail).toBeNull();
    });

    it('sets customer email', () => {
      const { result } = renderHook(() => useCart(), { wrapper });

      act(() => {
        result.current.setCustomerEmail('test@example.com');
      });

      expect(result.current.customerEmail).toBe('test@example.com');
    });
  });

  describe('color updates', () => {
    it('updates item color', () => {
      const { result } = renderHook(() => useCart(), { wrapper });
      const item = createMockCartItem();

      act(() => {
        result.current.addToCart(item);
      });

      const newColor = {
        id: '2',
        name: 'White',
        hex_code: '#FFFFFF',
        price_adjustment: 0,
        created_at: new Date().toISOString(),
      };

      act(() => {
        result.current.updateCartItemColor(item.id, newColor);
      });

      expect(result.current.cart[0].color).toBe('White');
      expect(result.current.cart[0].colorHex).toBe('#FFFFFF');
    });
  });
});
