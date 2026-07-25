/**
 * Cart Service Layer
 *
 * Simple, direct database operations for cart persistence.
 * Session ID from session-manager provides persistence across refreshes.
 */

import { supabase, CartItem } from './supabase';
import { getGuestSessionId, renewSession } from './session-manager';
import type { DeliveryMethod, PickupLocation } from '../context/CartContext';

interface GuestCartRow {
  id: string;
  session_id: string;
  product_type: string;
  print_type: string;
  color: string;
  size: string;
  quantity: number;
  price: number;
  notes?: string;
  artwork_files: unknown;
  created_at: string;
  updated_at: string;
}

interface DeliveryPreferences {
  delivery_method: DeliveryMethod;
  pickup_location: PickupLocation | null;
}

function dbRowToCartItem(row: GuestCartRow): CartItem {
  return {
    id: row.id,
    productType: row.product_type,
    printType: row.print_type,
    printSurcharge: 0,
    color: row.color,
    colorHex: '#cbd5e1',
    colorAdjustment: 0,
    size: row.size,
    quantity: row.quantity,
    price: row.price,
    notes: row.notes,
    artwork: Array.isArray(row.artwork_files) ? row.artwork_files : [],
    productBreakdown: [],
  };
}

function cartItemToDbRow(item: CartItem, sessionId: string) {
  return {
    id: item.id,
    session_id: sessionId,
    product_type: item.productType,
    print_type: item.printType,
    color: item.color,
    size: item.size,
    quantity: item.quantity,
    price: item.price,
    notes: item.notes || null,
    artwork_files: item.artwork || [],
  };
}

export async function loadCartFromDatabase(): Promise<CartItem[]> {
  try {
    const sessionId = getGuestSessionId();

    const { data, error } = await supabase
      .from('guest_carts')
      .select('*')
      .eq('session_id', sessionId)
      .gt('expires_at', new Date().toISOString());

    if (error) {
      console.error('Database error loading cart:', error);
      return [];
    }

    return (data || []).map(dbRowToCartItem);
  } catch (error) {
    console.error('Exception loading cart:', error);
    return [];
  }
}

export async function saveCartItem(item: CartItem): Promise<void> {
  try {
    const sessionId = getGuestSessionId();
    renewSession();

    const dbRow = cartItemToDbRow(item, sessionId);

    const { error } = await supabase
      .from('guest_carts')
      .upsert(dbRow, { onConflict: 'id' });

    if (error) {
      console.error('Failed to save cart item:', error);
    }
  } catch (error) {
    console.error('Exception saving cart item:', error);
  }
}

export async function removeCartItem(itemId: string): Promise<void> {
  try {
    const sessionId = getGuestSessionId();

    const { error } = await supabase
      .from('guest_carts')
      .delete()
      .eq('id', itemId)
      .eq('session_id', sessionId);

    if (error) {
      console.error('Failed to remove cart item:', error);
    }
  } catch (error) {
    console.error('Exception removing cart item:', error);
  }
}

export async function updateCartItemQuantity(itemId: string, quantity: number): Promise<void> {
  try {
    const sessionId = getGuestSessionId();
    renewSession();

    const { error } = await supabase
      .from('guest_carts')
      .update({ quantity, updated_at: new Date().toISOString() })
      .eq('id', itemId)
      .eq('session_id', sessionId);

    if (error) {
      console.error('Failed to update cart item quantity:', error);
    }
  } catch (error) {
    console.error('Exception updating cart item quantity:', error);
  }
}

export async function clearCartInDatabase(): Promise<void> {
  try {
    const sessionId = getGuestSessionId();

    const { error } = await supabase
      .from('guest_carts')
      .delete()
      .eq('session_id', sessionId);

    if (error) {
      console.error('Failed to clear cart:', error);
    }
  } catch (error) {
    console.error('Exception clearing cart:', error);
  }
}

export async function loadDeliveryPreferences(): Promise<DeliveryPreferences | null> {
  try {
    const sessionId = getGuestSessionId();

    const { data, error } = await supabase
      .from('cart_delivery_preferences')
      .select('delivery_method, pickup_location')
      .eq('session_id', sessionId)
      .maybeSingle();

    if (error) {
      console.error('Failed to load delivery preferences:', error);
      return null;
    }

    if (!data) {
      return null;
    }

    return {
      delivery_method: data.delivery_method as DeliveryMethod,
      pickup_location: data.pickup_location as PickupLocation | null,
    };
  } catch (error) {
    console.error('Exception loading delivery preferences:', error);
    return null;
  }
}

export async function saveDeliveryPreferences(
  deliveryMethod: DeliveryMethod,
  pickupLocation: PickupLocation | null
): Promise<void> {
  try {
    const sessionId = getGuestSessionId();

    const { error } = await supabase
      .from('cart_delivery_preferences')
      .upsert({
        session_id: sessionId,
        delivery_method: deliveryMethod,
        pickup_location: pickupLocation,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'session_id'
      });

    if (error) {
      console.error('Failed to save delivery preferences:', error);
    }
  } catch (error) {
    console.error('Exception saving delivery preferences:', error);
  }
}
