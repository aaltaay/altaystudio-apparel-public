import '@testing-library/jest-dom';
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: vi.fn((index: number) => Object.keys(store)[index] ?? null),
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

Object.defineProperty(window, 'crypto', {
  value: {
    randomUUID: () => 'test-uuid-' + Math.random().toString(36).substring(2, 9),
  },
});

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        data: [],
        error: null,
      })),
    })),
  },
  calculateCartItemQuantity: vi.fn((item) => item.quantity),
}));

vi.mock('../lib/progressive-pricing', () => ({
  PRICING_CONFIG: {
    MAX_DISCOUNT_PERCENT: 20,
    MAX_DISCOUNT_QUANTITY: 30,
    FREE_SHIPPING_THRESHOLD: 100,
    STANDARD_SHIPPING_FEE: 10.99,
  },
  getDiscountPercent: vi.fn((quantity) => quantity <= 1 ? 0 : Math.min(20, ((quantity - 1) / 29) * 20)),
  calculateProgressiveDiscount: vi.fn((quantity, basePrice) => basePrice * 0.1),
  calculateCartSubtotal: vi.fn((cart) => cart.reduce((sum: number, item: { price: number; quantity: number }) => sum + item.price * item.quantity, 0)),
  calculateCartTotalQuantity: vi.fn((cart) => cart.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0)),
  calculateCartItemTotalInCart: vi.fn((item) => item.price * item.quantity),
}));
