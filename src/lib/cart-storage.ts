/**
 * Cart Storage - Simple localStorage-based persistence
 *
 * Works exactly like ThemeContext - synchronous localStorage operations
 * Single source of truth: localStorage snapshot linked to session ID
 */

import { CartItem } from './supabase';
import { getGuestSessionId } from './session-manager';
import type { DeliveryMethod, PickupLocation } from '../context/CartContext';

const CART_SNAPSHOT_KEY = 'altay_cart_snapshot';
const CART_VERSION = 1;

interface CartSnapshot {
  version: number;
  sessionId: string;
  items: CartItem[];
  deliveryMethod: DeliveryMethod;
  pickupLocation: PickupLocation | null;
  timestamp: string;
}

/**
 * Saves the full cart snapshot to localStorage
 * Called on every cart change (add, remove, update, delivery change)
 */
export function saveCartSnapshot(
  items: CartItem[],
  deliveryMethod: DeliveryMethod,
  pickupLocation: PickupLocation | null
): void {
  try {
    const sessionId = getGuestSessionId();

    // Strip out artworkFiles (File objects) before saving - they can't be serialized
    // Keep only the artwork metadata (with preview URLs or storage paths)
    const serializableItems = items.map(item => {
      const { artworkFiles, ...rest } = item as any;
      return rest;
    });

    const snapshot: CartSnapshot = {
      version: CART_VERSION,
      sessionId,
      items: serializableItems,
      deliveryMethod,
      pickupLocation,
      timestamp: new Date().toISOString(),
    };

    localStorage.setItem(CART_SNAPSHOT_KEY, JSON.stringify(snapshot));

    console.log(
      `cart.save ok | version:${CART_VERSION} | items:${items.length} | snapshot:${new Date(snapshot.timestamp).toLocaleString()}`
    );
  } catch (error) {
    console.error('cart.save failed:', error);
  }
}

/**
 * Loads the cart snapshot from localStorage
 * Called synchronously during CartContext initialization (like theme)
 */
export function loadCartSnapshot(): {
  items: CartItem[];
  deliveryMethod: DeliveryMethod;
  pickupLocation: PickupLocation | null;
  timestamp?: string;
} {
  const defaultState = {
    items: [],
    deliveryMethod: 'pickup' as DeliveryMethod,
    pickupLocation: 'demo-city' as PickupLocation,
  };

  try {
    const stored = localStorage.getItem(CART_SNAPSHOT_KEY);

    if (!stored) {
      console.log('cart.restore ok | version:1 | items:0 | snapshot:none (new session)');
      return defaultState;
    }

    const snapshot = JSON.parse(stored) as CartSnapshot;
    const currentSessionId = getGuestSessionId();

    // Validate snapshot
    if (snapshot.version !== CART_VERSION) {
      console.log(`cart.restore failed | reason:version mismatch (${snapshot.version} vs ${CART_VERSION})`);
      return defaultState;
    }

    if (snapshot.sessionId !== currentSessionId) {
      console.log(`cart.restore failed | reason:session mismatch`);
      return defaultState;
    }

    // Validate items structure
    if (!Array.isArray(snapshot.items)) {
      console.log('cart.restore failed | reason:invalid items array');
      return defaultState;
    }

    // Validate and clean artwork in each item
    const validatedItems = snapshot.items.map((item, index) => {
      if (item.artwork && Array.isArray(item.artwork)) {
        // Validate artwork structure
        const validArtwork = item.artwork.filter((art: any) => {
          if (!art || typeof art !== 'object') {
            console.log(`cart.artwork.corruption | item:${index} | reason:invalid artwork object`);
            return false;
          }

          // Check for required fields
          if (!art.filename || typeof art.filename !== 'string') {
            console.log(`cart.artwork.corruption | item:${index} | reason:missing filename`);
            return false;
          }

          if (!art.placement || typeof art.placement !== 'string') {
            console.log(`cart.artwork.corruption | item:${index} | reason:missing placement`);
            return false;
          }

          // If storagePath exists, it must be a valid string
          if (art.storagePath !== undefined && typeof art.storagePath !== 'string') {
            console.log(`cart.artwork.corruption | item:${index} | reason:invalid storagePath`);
            return false;
          }

          return true;
        });

        return { ...item, artwork: validArtwork };
      }
      return item;
    });

    console.log(
      `cart.restore ok | version:${snapshot.version} | items:${validatedItems.length} | snapshot:${new Date(snapshot.timestamp).toLocaleString()}`
    );

    return {
      items: validatedItems,
      deliveryMethod: snapshot.deliveryMethod ?? null,
      pickupLocation: snapshot.pickupLocation ?? 'demo-city',
      timestamp: snapshot.timestamp,
    };
  } catch (error) {
    console.error('cart.restore failed | reason:', error);
    return defaultState;
  }
}

/**
 * Clears the cart snapshot from localStorage
 * Called on successful checkout or manual clear
 */
export function clearCartSnapshot(): void {
  try {
    localStorage.removeItem(CART_SNAPSHOT_KEY);
    console.log('cart.clear ok | snapshot removed');
  } catch (error) {
    console.error('cart.clear failed:', error);
  }
}
