import { describe, it, expect } from 'vitest';
import { calculateShippingCost, SHIPPING_CONFIG } from './CartContext';

describe('CartContext utilities', () => {
  describe('calculateShippingCost', () => {
    it('returns 0 for pickup delivery', () => {
      expect(calculateShippingCost(50, 'pickup')).toBe(0);
      expect(calculateShippingCost(0, 'pickup')).toBe(0);
      expect(calculateShippingCost(200, 'pickup')).toBe(0);
    });

    it('returns 0 for shipping when free coupon is applied', () => {
      expect(calculateShippingCost(50, 'shipping', true)).toBe(0);
      expect(calculateShippingCost(0, 'shipping', true)).toBe(0);
    });

    it('returns 0 for shipping when subtotal meets free threshold', () => {
      expect(calculateShippingCost(100, 'shipping')).toBe(0);
      expect(calculateShippingCost(150, 'shipping')).toBe(0);
    });

    it('returns standard fee for shipping below threshold', () => {
      expect(calculateShippingCost(50, 'shipping')).toBe(SHIPPING_CONFIG.STANDARD_SHIPPING_FEE);
      expect(calculateShippingCost(99, 'shipping')).toBe(SHIPPING_CONFIG.STANDARD_SHIPPING_FEE);
    });

    it('returns 0 for exactly the threshold amount', () => {
      expect(calculateShippingCost(SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD, 'shipping')).toBe(0);
    });
  });

  describe('SHIPPING_CONFIG', () => {
    it('has expected values', () => {
      expect(SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD).toBe(100);
      expect(SHIPPING_CONFIG.STANDARD_SHIPPING_FEE).toBe(10.99);
    });
  });
});
