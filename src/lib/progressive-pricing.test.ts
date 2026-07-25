import { describe, it, expect, vi, beforeAll } from 'vitest';

vi.unmock('./progressive-pricing');

import {
  getDiscountPercent,
  calculateProgressiveDiscount,
  calculateDiscountedPrice,
  getProgressPercentage,
  isMaxSavingsUnlocked,
  getNextMilestonePercent,
  getTotalSavings,
  getPricingMilestones,
  PRICING_CONFIG,
} from './progressive-pricing';

describe('progressive-pricing', () => {
  describe('getDiscountPercent', () => {
    it('returns 0 for quantity of 1 or less', () => {
      expect(getDiscountPercent(0)).toBe(0);
      expect(getDiscountPercent(1)).toBe(0);
    });

    it('returns max discount for quantity at or above max', () => {
      expect(getDiscountPercent(30)).toBe(20);
      expect(getDiscountPercent(50)).toBe(20);
      expect(getDiscountPercent(100)).toBe(20);
    });

    it('calculates linear discount for quantities between 2 and 29', () => {
      const qty15 = getDiscountPercent(15);
      expect(qty15).toBeGreaterThan(0);
      expect(qty15).toBeLessThan(20);
    });

    it('increases progressively with quantity', () => {
      const discount5 = getDiscountPercent(5);
      const discount10 = getDiscountPercent(10);
      const discount20 = getDiscountPercent(20);
      expect(discount10).toBeGreaterThan(discount5);
      expect(discount20).toBeGreaterThan(discount10);
    });
  });

  describe('calculateProgressiveDiscount', () => {
    it('returns 0 discount for quantity of 1', () => {
      expect(calculateProgressiveDiscount(1, 25)).toBe(0);
    });

    it('calculates correct discount amount', () => {
      const basePrice = 25;
      const qty = 30;
      const expectedDiscount = basePrice * 0.2;
      expect(calculateProgressiveDiscount(qty, basePrice)).toBe(expectedDiscount);
    });
  });

  describe('calculateDiscountedPrice', () => {
    it('returns base price for quantity of 1', () => {
      expect(calculateDiscountedPrice(25, 1)).toBe(25);
    });

    it('returns discounted price for max quantity', () => {
      const basePrice = 25;
      const maxDiscountedPrice = basePrice * 0.8;
      expect(calculateDiscountedPrice(basePrice, 30)).toBe(maxDiscountedPrice);
    });

    it('returns price between base and max discount for mid quantities', () => {
      const basePrice = 25;
      const discountedPrice = calculateDiscountedPrice(basePrice, 15);
      expect(discountedPrice).toBeGreaterThan(basePrice * 0.8);
      expect(discountedPrice).toBeLessThan(basePrice);
    });
  });

  describe('getProgressPercentage', () => {
    it('returns 0 for quantity of 1 or less', () => {
      expect(getProgressPercentage(0)).toBe(0);
      expect(getProgressPercentage(1)).toBe(0);
    });

    it('returns 100 for quantity at or above max', () => {
      expect(getProgressPercentage(30)).toBe(100);
      expect(getProgressPercentage(50)).toBe(100);
    });

    it('returns proportional percentage for mid quantities', () => {
      const progress15 = getProgressPercentage(15);
      expect(progress15).toBeGreaterThan(0);
      expect(progress15).toBeLessThan(100);
    });
  });

  describe('isMaxSavingsUnlocked', () => {
    it('returns false for quantities below max', () => {
      expect(isMaxSavingsUnlocked(1)).toBe(false);
      expect(isMaxSavingsUnlocked(15)).toBe(false);
      expect(isMaxSavingsUnlocked(29)).toBe(false);
    });

    it('returns true for quantities at or above max', () => {
      expect(isMaxSavingsUnlocked(30)).toBe(true);
      expect(isMaxSavingsUnlocked(50)).toBe(true);
    });
  });

  describe('getNextMilestonePercent', () => {
    it('returns null for quantity at or above max', () => {
      expect(getNextMilestonePercent(30)).toBeNull();
      expect(getNextMilestonePercent(50)).toBeNull();
    });

    it('returns next quantity and its discount percent', () => {
      const result = getNextMilestonePercent(5);
      expect(result).not.toBeNull();
      expect(result!.quantity).toBe(6);
      expect(result!.percent).toBeGreaterThan(getDiscountPercent(5));
    });
  });

  describe('getTotalSavings', () => {
    it('returns 0 for quantity of 1', () => {
      expect(getTotalSavings(25, 1)).toBe(0);
    });

    it('calculates correct total savings', () => {
      const basePrice = 25;
      const qty = 30;
      const discountPerUnit = basePrice * 0.2;
      const expectedSavings = discountPerUnit * qty;
      expect(getTotalSavings(basePrice, qty)).toBe(expectedSavings);
    });
  });

  describe('getPricingMilestones', () => {
    it('returns array of milestones', () => {
      const milestones = getPricingMilestones();
      expect(Array.isArray(milestones)).toBe(true);
      expect(milestones.length).toBe(5);
    });

    it('first milestone has 0 percent', () => {
      const milestones = getPricingMilestones();
      expect(milestones[0].percent).toBe(0);
      expect(milestones[0].quantity).toBe(1);
    });

    it('last milestone has max percent', () => {
      const milestones = getPricingMilestones();
      const lastMilestone = milestones[milestones.length - 1];
      expect(lastMilestone.percent).toBe(PRICING_CONFIG.MAX_DISCOUNT_PERCENT);
    });
  });

  describe('PRICING_CONFIG', () => {
    it('has expected max discount values', () => {
      expect(PRICING_CONFIG.MAX_DISCOUNT_PERCENT).toBe(20);
      expect(PRICING_CONFIG.MAX_DISCOUNT_QUANTITY).toBe(30);
    });
  });
});
