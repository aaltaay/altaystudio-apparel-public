import type { CartItem } from './supabase';
import { calculateCartItemTotalInCart } from './progressive-pricing';

export type CouponDiscountType = 'free' | 'percent' | null;

export interface CouponDiscountResult {
  discountAmount: number;
  discountedItemName: string | null;
  isFullOrderDiscount: boolean;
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

export function getHighestPricedItemUnitPrice(cart: CartItem[]): { price: number; itemName: string } | null {
  if (cart.length === 0) return null;

  let highestPrice = 0;
  let highestPricedItemName = '';

  for (const item of cart) {
    const itemQuantity = calculateItemQuantity(item);
    if (itemQuantity === 0) continue;

    const itemTotal = calculateCartItemTotalInCart(item, cart);
    const unitPrice = itemTotal / itemQuantity;

    if (unitPrice > highestPrice) {
      highestPrice = unitPrice;
      highestPricedItemName = item.productType;
    }
  }

  return highestPrice > 0 ? { price: highestPrice, itemName: highestPricedItemName } : null;
}

function normalizeProductType(type: string): string {
  return type.toLowerCase().replace(/['\s]/g, '_').replace(/__+/g, '_');
}

export function isProductEligibleForCoupon(productType: string, applicableProducts: string[] | null): boolean {
  if (!applicableProducts) return true;
  const normalized = normalizeProductType(productType);
  return applicableProducts.some(allowed =>
    normalized === allowed || normalized.includes(allowed) || allowed.includes(normalized)
  );
}

export function getIneligibleCartItems(cart: CartItem[], applicableProducts: string[] | null): CartItem[] {
  if (!applicableProducts) return [];
  return cart.filter(item => !isProductEligibleForCoupon(item.productType, applicableProducts));
}

export function hasOnlyEligibleItems(cart: CartItem[], applicableProducts: string[] | null): boolean {
  if (!applicableProducts) return true;
  return cart.every(item => isProductEligibleForCoupon(item.productType, applicableProducts));
}

export function calculateCouponDiscount(
  cart: CartItem[],
  subtotal: number,
  couponDiscountType: CouponDiscountType,
  couponDiscountPercent: number | null,
  applicableProducts?: string[] | null
): CouponDiscountResult {
  if (!couponDiscountType) {
    return { discountAmount: 0, discountedItemName: null, isFullOrderDiscount: false };
  }

  if (applicableProducts && !hasOnlyEligibleItems(cart, applicableProducts)) {
    return { discountAmount: 0, discountedItemName: null, isFullOrderDiscount: false };
  }

  if (couponDiscountType === 'free') {
    return { discountAmount: subtotal, discountedItemName: null, isFullOrderDiscount: true };
  }

  if (couponDiscountType === 'percent' && couponDiscountPercent) {
    const highestPriced = getHighestPricedItemUnitPrice(cart);
    if (!highestPriced) {
      return { discountAmount: 0, discountedItemName: null, isFullOrderDiscount: false };
    }

    const discountAmount = (highestPriced.price * couponDiscountPercent) / 100;
    return {
      discountAmount,
      discountedItemName: highestPriced.itemName,
      isFullOrderDiscount: false,
    };
  }

  return { discountAmount: 0, discountedItemName: null, isFullOrderDiscount: false };
}
