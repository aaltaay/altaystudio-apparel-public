// IMPORTANT: Keep in sync with supabase/functions/_shared/pricing.ts
// This is the single source of truth for pricing logic - backend imports from _shared/pricing.ts

import type { CartItem } from './supabase';

export const PRICING_CONFIG = {
  MAX_DISCOUNT_PERCENT: 20,
  MAX_DISCOUNT_QUANTITY: 30,
  FREE_SHIPPING_THRESHOLD: 100,
  STANDARD_SHIPPING_FEE: 10.99,
};

export function getDiscountPercent(quantity: number): number {
  if (quantity <= 1) return 0;
  if (quantity >= PRICING_CONFIG.MAX_DISCOUNT_QUANTITY) return PRICING_CONFIG.MAX_DISCOUNT_PERCENT;
  return ((quantity - 1) / (PRICING_CONFIG.MAX_DISCOUNT_QUANTITY - 1)) * PRICING_CONFIG.MAX_DISCOUNT_PERCENT;
}

export function calculateProgressiveDiscount(quantity: number, basePrice: number): number {
  const percent = getDiscountPercent(quantity);
  return basePrice * (percent / 100);
}

export function calculateDiscountedPrice(basePrice: number, quantity: number): number {
  const discount = calculateProgressiveDiscount(quantity, basePrice);
  return basePrice - discount;
}

export function getProgressPercentage(quantity: number): number {
  if (quantity <= 1) return 0;
  if (quantity >= PRICING_CONFIG.MAX_DISCOUNT_QUANTITY) return 100;
  return ((quantity - 1) / (PRICING_CONFIG.MAX_DISCOUNT_QUANTITY - 1)) * 100;
}

export function isMaxSavingsUnlocked(quantity: number): boolean {
  return quantity >= PRICING_CONFIG.MAX_DISCOUNT_QUANTITY;
}

export function getNextMilestonePercent(quantity: number): { quantity: number; percent: number } | null {
  if (quantity >= PRICING_CONFIG.MAX_DISCOUNT_QUANTITY) return null;
  const nextQty = quantity + 1;
  return {
    quantity: nextQty,
    percent: getDiscountPercent(nextQty),
  };
}

export function getTotalSavings(basePrice: number, quantity: number): number {
  const discount = calculateProgressiveDiscount(quantity, basePrice);
  return discount * quantity;
}

export interface PricingMilestone {
  quantity: number;
  percent: number;
  label: string;
}

export function getPricingMilestones(): PricingMilestone[] {
  return [
    { quantity: 1, percent: 0, label: '1' },
    { quantity: 8, percent: Math.round(getDiscountPercent(8)), label: '8' },
    { quantity: 15, percent: Math.round(getDiscountPercent(15)), label: '15' },
    { quantity: 22, percent: Math.round(getDiscountPercent(22)), label: '22' },
    { quantity: 30, percent: 20, label: '30+' },
  ];
}

function hasCustomPrint(item: CartItem): boolean {
  return Boolean((item.artwork && item.artwork.length > 0) || (item.artworkFiles && item.artworkFiles.length > 0));
}

// Per-unit discount for a product within an item: the better of the cart-wide
// progressive (volume) discount and the item's set/bundle discount. They never stack.
export function calculateItemUnitDiscount(item: CartItem, basePrice: number, totalQuantityAcrossCart: number): number {
  if (!hasCustomPrint(item)) return 0;
  const progressive = calculateProgressiveDiscount(totalQuantityAcrossCart, basePrice);
  const bundle = item.bundleDiscountPercent ? basePrice * (item.bundleDiscountPercent / 100) : 0;
  return Math.max(progressive, bundle);
}

function calculateItemQuantity(item: CartItem): number {
  if (item.productBreakdown && item.productBreakdown.length > 0) {
    return item.productBreakdown.reduce(
      (total, product) => total + product.sizeQuantities.reduce((sum, sq) => sum + sq.quantity, 0),
      0
    );
  }
  if (item.sizeQuantities && item.sizeQuantities.length > 0) {
    const sizeQtyTotal = item.sizeQuantities.reduce((s, sq) => s + sq.quantity, 0);
    if (sizeQtyTotal > 0) return sizeQtyTotal;
  }
  return item.quantity || 1;
}

export function calculateCartTotalQuantity(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + calculateItemQuantity(item), 0);
}

function calculateCartItemTotalInternal(item: CartItem, totalQuantityAcrossCart: number): number {
  if (!item.productBreakdown || item.productBreakdown.length === 0) {
    const basePrice = item.price;
    const itemDiscount = calculateItemUnitDiscount(item, basePrice, totalQuantityAcrossCart);

    if (item.sizeQuantities && item.sizeQuantities.length > 0) {
      const totalSizeSurcharge = item.sizeQuantities.reduce((s, sq) => s + sq.surcharge * sq.quantity, 0);
      const itemQty = calculateItemQuantity(item);
      const avgSizeSurcharge = itemQty > 0 ? totalSizeSurcharge / itemQty : 0;
      const basePricePerItem = basePrice - avgSizeSurcharge - itemDiscount;
      return item.sizeQuantities.reduce((s, sq) => s + (basePricePerItem + sq.surcharge) * sq.quantity, 0);
    }
    return (basePrice - itemDiscount) * item.quantity;
  }

  let total = 0;
  const printSurcharge = item.printSurcharge || 0;
  const colorAdjustment = item.colorAdjustment || 0;

  for (const product of item.productBreakdown) {
    const productDiscount = calculateItemUnitDiscount(item, product.basePrice, totalQuantityAcrossCart);
    for (const sq of product.sizeQuantities) {
      if (sq.quantity > 0) {
        const unitPrice = product.basePrice + printSurcharge + colorAdjustment + sq.surcharge - productDiscount;
        total += unitPrice * sq.quantity;
      }
    }
  }
  return total;
}

export function calculateCartSubtotal(cart: CartItem[]): number {
  const totalQuantity = calculateCartTotalQuantity(cart);
  return cart.reduce((sum, item) => sum + calculateCartItemTotalInternal(item, totalQuantity), 0);
}

export function calculateCartItemTotalInCart(item: CartItem, cart: CartItem[]): number {
  const totalQuantity = calculateCartTotalQuantity(cart);
  return calculateCartItemTotalInternal(item, totalQuantity);
}

export function calculateCartTotalSavings(cart: CartItem[]): number {
  const totalQuantity = calculateCartTotalQuantity(cart);

  return cart.reduce((savings, item) => {
    if (!hasCustomPrint(item)) return savings;

    if (!item.productBreakdown || item.productBreakdown.length === 0) {
      const discount = calculateItemUnitDiscount(item, item.price, totalQuantity);
      return savings + discount * calculateItemQuantity(item);
    }

    let itemSavings = 0;
    for (const product of item.productBreakdown) {
      const discount = calculateItemUnitDiscount(item, product.basePrice, totalQuantity);
      const productQty = product.sizeQuantities.reduce((s, sq) => s + sq.quantity, 0);
      itemSavings += discount * productQty;
    }
    return savings + itemSavings;
  }, 0);
}
