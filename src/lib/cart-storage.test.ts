import { describe, it, expect, beforeEach, vi } from 'vitest';
import { saveCartSnapshot, loadCartSnapshot, clearCartSnapshot } from './cart-storage';
import { CartItem } from './supabase';

vi.mock('./session-manager', () => ({
  getGuestSessionId: vi.fn(() => 'test-session-123'),
}));

const createMockCartItem = (overrides: Partial<CartItem> = {}): CartItem => ({
  id: 'test-item-1',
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

describe('cart-storage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('saveCartSnapshot', () => {
    it('saves cart items to localStorage', () => {
      const items = [createMockCartItem()];

      saveCartSnapshot(items, 'pickup', 'demo-city');

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'altay_cart_snapshot',
        expect.any(String)
      );
    });

    it('includes session ID in snapshot', () => {
      const items = [createMockCartItem()];

      saveCartSnapshot(items, 'pickup', 'demo-city');

      const savedData = JSON.parse(
        (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls[0][1]
      );
      expect(savedData.sessionId).toBe('test-session-123');
    });

    it('includes delivery method in snapshot', () => {
      saveCartSnapshot([], 'shipping', null);

      const savedData = JSON.parse(
        (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls[0][1]
      );
      expect(savedData.deliveryMethod).toBe('shipping');
    });

    it('strips artworkFiles from items', () => {
      const items = [
        createMockCartItem({
          artwork: [{ filename: 'test.png', placement: 'front' }],
        }),
      ];
      (items[0] as any).artworkFiles = [new File([], 'test.png')];

      saveCartSnapshot(items, 'pickup', 'demo-city');

      const savedData = JSON.parse(
        (localStorage.setItem as ReturnType<typeof vi.fn>).mock.calls[0][1]
      );
      expect(savedData.items[0].artworkFiles).toBeUndefined();
    });
  });

  describe('loadCartSnapshot', () => {
    it('returns default state when no snapshot exists', () => {
      const result = loadCartSnapshot();

      expect(result.items).toEqual([]);
      expect(result.deliveryMethod).toBe('pickup');
      expect(result.pickupLocation).toBe('demo-city');
    });

    it('returns default state for version mismatch', () => {
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(
        JSON.stringify({
          version: 999,
          sessionId: 'test-session-123',
          items: [createMockCartItem()],
          deliveryMethod: 'pickup',
          pickupLocation: 'demo-city',
          timestamp: new Date().toISOString(),
        })
      );

      const result = loadCartSnapshot();

      expect(result.items).toEqual([]);
    });

    it('returns default state for session mismatch', () => {
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(
        JSON.stringify({
          version: 1,
          sessionId: 'different-session',
          items: [createMockCartItem()],
          deliveryMethod: 'pickup',
          pickupLocation: 'demo-city',
          timestamp: new Date().toISOString(),
        })
      );

      const result = loadCartSnapshot();

      expect(result.items).toEqual([]);
    });

    it('loads valid snapshot', () => {
      const items = [createMockCartItem()];
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(
        JSON.stringify({
          version: 1,
          sessionId: 'test-session-123',
          items,
          deliveryMethod: 'shipping',
          pickupLocation: null,
          timestamp: new Date().toISOString(),
        })
      );

      const result = loadCartSnapshot();

      expect(result.items).toHaveLength(1);
      expect(result.deliveryMethod).toBe('shipping');
    });

    it('validates artwork structure', () => {
      const items = [
        createMockCartItem({
          artwork: [
            { filename: 'valid.png', placement: 'front' },
            { filename: '', placement: 'back' },
          ],
        }),
      ];

      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(
        JSON.stringify({
          version: 1,
          sessionId: 'test-session-123',
          items,
          deliveryMethod: 'pickup',
          pickupLocation: 'demo-city',
          timestamp: new Date().toISOString(),
        })
      );

      const result = loadCartSnapshot();

      expect(result.items[0].artwork).toHaveLength(1);
      expect(result.items[0].artwork![0].filename).toBe('valid.png');
    });
  });

  describe('clearCartSnapshot', () => {
    it('removes snapshot from localStorage', () => {
      clearCartSnapshot();

      expect(localStorage.removeItem).toHaveBeenCalledWith('altay_cart_snapshot');
    });
  });
});
