import { createClient, SupabaseClient } from 'npm:@supabase/supabase-js@2.49.1';

export interface CheckoutSessionData {
  orderReference: string | null;
  event_id?: string;
  coupon_code?: string;
  cart_data?: any[];
  alreadyProcessed?: boolean;
}

export interface OrderFinalizeResult {
  success: boolean;
  orderReference: string | null;
  alreadyProcessed?: boolean;
  error?: string;
}

export function createServiceClient(): SupabaseClient {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );
}

export function generateOrderReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'ALT-';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function calculateItemQuantity(item: any): number {
  if (item.productBreakdown && Array.isArray(item.productBreakdown) && item.productBreakdown.length > 0) {
    return item.productBreakdown.reduce((sum: number, product: any) => {
      if (product.sizeQuantities && Array.isArray(product.sizeQuantities)) {
        return sum + product.sizeQuantities.reduce((s: number, sq: any) => s + (sq.quantity || 0), 0);
      }
      return sum;
    }, 0);
  }

  if (item.sizeQuantities && Array.isArray(item.sizeQuantities) && item.sizeQuantities.length > 0) {
    const sizeQtyTotal = item.sizeQuantities.reduce((s: number, sq: any) => s + (sq.quantity || 0), 0);
    if (sizeQtyTotal > 0) return sizeQtyTotal;
  }

  return item.quantity || 1;
}

export function calculateTotalQuantity(cartData: any[]): number {
  return cartData.reduce((sum: number, item: any) => sum + calculateItemQuantity(item), 0);
}

export function aggregateSizes(cartData: any[]): Record<string, number> {
  const sizes: Record<string, number> = {};

  cartData.forEach((item: any) => {
    if (item.productBreakdown && Array.isArray(item.productBreakdown) && item.productBreakdown.length > 0) {
      item.productBreakdown.forEach((product: any) => {
        if (product.sizeQuantities && Array.isArray(product.sizeQuantities)) {
          product.sizeQuantities.forEach((sq: any) => {
            if (sq.quantity > 0 && sq.size) {
              sizes[sq.size] = (sizes[sq.size] || 0) + sq.quantity;
            }
          });
        }
      });
      return;
    }

    if (item.sizeQuantities && Array.isArray(item.sizeQuantities) && item.sizeQuantities.length > 0) {
      const hasQty = item.sizeQuantities.some((sq: any) => sq.quantity > 0);
      if (hasQty) {
        item.sizeQuantities.forEach((sq: any) => {
          if (sq.quantity > 0 && sq.size) {
            sizes[sq.size] = (sizes[sq.size] || 0) + sq.quantity;
          }
        });
        return;
      }
    }

    if (item.size && item.size !== 'Not specified') {
      const sizeStr = String(item.size);
      const sizeMatch = sizeStr.match(/^([A-Z0-9]+)/);
      if (sizeMatch) {
        sizes[sizeMatch[1]] = (sizes[sizeMatch[1]] || 0) + (item.quantity || 1);
      } else {
        sizes[sizeStr] = (sizes[sizeStr] || 0) + (item.quantity || 1);
      }
    }
  });

  return sizes;
}

export function buildLineItems(cartData: any[]): any[] {
  return cartData.map((item: any) => {
    const lineItem: any = {
      productName: item.productName || item.productType || 'Unknown',
      printType: item.printType || 'Blank',
      color: item.color || 'Unknown',
      quantity: calculateItemQuantity(item),
      notes: item.notes || '',
    };

    if (item.productBreakdown && Array.isArray(item.productBreakdown) && item.productBreakdown.length > 0) {
      lineItem.productBreakdown = item.productBreakdown.map((product: any) => ({
        productName: product.productName,
        productId: product.productId,
        sizeQuantities: product.sizeQuantities || [],
      }));
    } else if (item.sizeQuantities && Array.isArray(item.sizeQuantities) && item.sizeQuantities.length > 0) {
      lineItem.sizeQuantities = item.sizeQuantities.filter((sq: any) => sq.quantity > 0);
    } else if (item.size) {
      lineItem.size = item.size;
    }

    return lineItem;
  });
}

export interface StripeSessionInfo {
  id: string;
  amount_total: number | null;
  amount_subtotal: number | null;
  currency: string | null;
  customer_details: {
    name: string | null;
    email: string | null;
    phone: string | null;
  } | null;
  shipping_details: {
    name: string | null;
    address: {
      line1: string | null;
      line2: string | null;
      city: string | null;
      state: string | null;
      postal_code: string | null;
      country: string | null;
    } | null;
  } | null;
  metadata: Record<string, string> | null;
}

export async function finalizeOrderFromSession(
  supabase: SupabaseClient,
  sessionDbId: string,
  stripeSession: StripeSessionInfo
): Promise<CheckoutSessionData> {
  console.log('\n=== FINALIZE ORDER FROM SESSION ===');
  console.log('Session DB ID:', sessionDbId);
  console.log('Stripe Session ID:', stripeSession.id);

  const { data: existingOrder, error: existingError } = await supabase
    .from('admin_orders')
    .select('order_reference')
    .eq('checkout_session_id', stripeSession.id)
    .maybeSingle();

  if (existingOrder?.order_reference) {
    console.log('Order already exists with reference:', existingOrder.order_reference);
    return {
      orderReference: existingOrder.order_reference,
      alreadyProcessed: true,
    };
  }

  const { data: checkoutSession, error: fetchError } = await supabase
    .from('checkout_sessions')
    .select('*')
    .eq('id', sessionDbId)
    .single();

  if (fetchError || !checkoutSession) {
    console.error('Failed to fetch checkout session:', fetchError);
    return { orderReference: null };
  }

  const cartData = checkoutSession.cart_data || [];
  const deliveryMethod = checkoutSession.delivery_method || 'pickup';

  if (cartData.length === 0) {
    console.error('Cart data is empty');
    return { orderReference: null };
  }

  const firstItem = cartData[0];
  const totalQuantity = calculateTotalQuantity(cartData);
  const sizes = aggregateSizes(cartData);
  const lineItems = buildLineItems(cartData);

  console.log('Order calculation:', {
    totalQuantity,
    sizes,
    lineItemsCount: lineItems.length,
  });

  const requiresPrinting = cartData.some((item: any) => {
    const printType = (item.printType || '').toLowerCase();
    return printType !== '' && printType !== 'blank' && printType !== 'none';
  });

  const orderReference = generateOrderReference();

  let orderStatus: string;
  if (!requiresPrinting) {
    orderStatus = 'approved';
  } else {
    orderStatus = 'order_received';
  }

  console.log('Order status determination:', {
    requiresPrinting,
    orderStatus,
    printTypes: cartData.map((item: any) => item.printType),
  });

  const shippingAddress = stripeSession.shipping_details?.address ? {
    name: stripeSession.shipping_details.name || stripeSession.customer_details?.name || '',
    street: [stripeSession.shipping_details.address.line1, stripeSession.shipping_details.address.line2].filter(Boolean).join(', '),
    city: stripeSession.shipping_details.address.city || '',
    state: stripeSession.shipping_details.address.state || '',
    zip: stripeSession.shipping_details.address.postal_code || '',
    phone: stripeSession.customer_details?.phone || null,
  } : null;

  const allNotes = cartData
    .map((item: any) => item.notes)
    .filter(Boolean)
    .join('; ');

  const productTypeSummary = cartData.length > 1
    ? `${firstItem.productName || firstItem.productType || 'Unknown'} + ${cartData.length - 1} more`
    : firstItem.productName || firstItem.productType || 'Unknown';

  const orderType = stripeSession.metadata?.order_type ||
    (cartData.some((item: any) => item.orderType === 'store') ?
      (cartData.every((item: any) => item.orderType === 'store') ? 'store' : 'mixed') : 'custom');

  // Generate mock USPS tracking number for shipping orders
  const trackingNumber = deliveryMethod === 'shipping'
    ? '94001' + Array.from({ length: 17 }, () => Math.floor(Math.random() * 10)).join('')
    : null;
  const trackingUrl = trackingNumber
    ? `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`
    : null;

  const adminOrderData = {
    checkout_session_id: stripeSession.id,
    order_reference: orderReference,
    order_date: new Date().toISOString(),
    customer_name: stripeSession.customer_details?.name || 'Customer',
    customer_email: stripeSession.customer_details?.email || '',
    customer_phone: stripeSession.customer_details?.phone || null,
    product_type: productTypeSummary,
    quantity: totalQuantity,
    color: firstItem.color || 'Unknown',
    sizes,
    print_location: firstItem.printType || 'Blank',
    print_type: firstItem.printType,
    shipping_method: deliveryMethod,
    shipping_address: shippingAddress,
    order_status: orderStatus,
    production_status: 'not_started',
    sla_start_date: new Date().toISOString(),
    total_amount: (stripeSession.amount_total || 0) / 100,
    special_instructions: allNotes || null,
    line_items: lineItems,
    order_type: orderType,
    utm_source: checkoutSession.utm_source || null,
    utm_medium: checkoutSession.utm_medium || null,
    utm_campaign: checkoutSession.utm_campaign || null,
    utm_term: checkoutSession.utm_term || null,
    utm_content: checkoutSession.utm_content || null,
    tracking_number: trackingNumber,
    carrier: trackingNumber ? 'USPS' : null,
    tracking_url: trackingUrl,
  };

  const { data: adminOrder, error: adminOrderError } = await supabase
    .from('admin_orders')
    .insert(adminOrderData)
    .select('id')
    .single();

  if (adminOrderError) {
    if (adminOrderError.code === '23505') {
      console.log('Order already exists (unique constraint), fetching existing...');
      const { data: existing } = await supabase
        .from('admin_orders')
        .select('order_reference')
        .eq('checkout_session_id', stripeSession.id)
        .maybeSingle();

      if (existing?.order_reference) {
        return {
          orderReference: existing.order_reference,
          alreadyProcessed: true,
        };
      }
    }
    console.error('Failed to create admin order:', adminOrderError);
    return { orderReference: null };
  }

  console.log('Admin order created:', adminOrder.id, 'with reference:', orderReference);

  let artworkRecordsCreated = 0;
  for (const item of cartData) {
    const artworkFiles = item.artworkFiles || item.artwork || [];
    console.log(`Processing item artwork: ${artworkFiles.length} files found`);

    for (const artwork of artworkFiles) {
      const storagePath = artwork.storagePath || artwork.storage_path || '';
      if (!storagePath) {
        console.warn('Skipping artwork with empty storagePath:', artwork.filename);
        continue;
      }

      const { error: artworkError } = await supabase
        .from('order_artwork')
        .insert({
          order_id: adminOrder.id,
          file_type: 'customer_upload',
          storage_path: storagePath,
          file_name: artwork.filename || 'artwork',
          placement: artwork.placement || 'front',
        });

      if (artworkError) {
        console.error('Failed to create artwork record:', artworkError);
      } else {
        artworkRecordsCreated++;
        console.log(`Artwork record created: ${artwork.filename} -> ${storagePath}`);
      }
    }
  }
  console.log(`Total artwork records created: ${artworkRecordsCreated}`);

  const { error: historyError } = await supabase
    .from('order_status_history')
    .insert({
      order_id: adminOrder.id,
      previous_status: null,
      new_status: orderStatus,
      changed_by: 'system',
      notes: 'Order created from checkout',
    });

  if (historyError) {
    console.error('Failed to create status history:', historyError);
  }

  console.log('Order finalization complete');
  return {
    orderReference,
    event_id: checkoutSession.event_id,
    coupon_code: checkoutSession.coupon_code,
    cart_data: cartData,
  };
}

export async function sendInvoiceEmailForOrder(
  supabase: SupabaseClient,
  stripeSession: StripeSessionInfo,
  orderReference: string,
  eventId?: string
): Promise<{ success: boolean; error?: string }> {
  console.log('\n>>> SEND INVOICE EMAIL STARTED');

  try {
    const sessionDbId = stripeSession.metadata?.session_db_id;
    let cartData: any[] = [];
    let deliveryMethod = 'pickup';
    let pickupLocation = null;

    if (sessionDbId) {
      const { data: checkoutSession, error: fetchError } = await supabase
        .from('checkout_sessions')
        .select('cart_data, delivery_method, pickup_location')
        .eq('id', sessionDbId)
        .single();

      if (fetchError || !checkoutSession) {
        console.error('Failed to fetch checkout session from database:', fetchError);
        throw new Error('Could not retrieve checkout session data');
      }

      cartData = checkoutSession.cart_data || [];
      deliveryMethod = checkoutSession.delivery_method || 'pickup';
      pickupLocation = checkoutSession.pickup_location;
    }

    const subtotal = (stripeSession.amount_subtotal || 0) / 100;
    const total = (stripeSession.amount_total || 0) / 100;
    const shippingCost = parseFloat(stripeSession.metadata?.shipping_cost || '0');
    const tax = total - subtotal - shippingCost;

    const invoiceData = {
      orderReference,
      customerEmail: stripeSession.customer_details?.email || '',
      customerName: stripeSession.customer_details?.name || 'Customer',
      customerPhone: stripeSession.customer_details?.phone || null,
      paymentStatus: 'Paid',
      orderDate: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      }),
      cartItems: cartData,
      deliveryMethod,
      pickupLocation,
      shippingAddress: stripeSession.shipping_details?.address ? {
        name: stripeSession.shipping_details.name,
        phone: stripeSession.customer_details?.phone || null,
        line1: stripeSession.shipping_details.address.line1,
        line2: stripeSession.shipping_details.address.line2,
        city: stripeSession.shipping_details.address.city,
        state: stripeSession.shipping_details.address.state,
        postal_code: stripeSession.shipping_details.address.postal_code,
        country: stripeSession.shipping_details.address.country,
      } : null,
      subtotal,
      designFee: 0,
      tax,
      shipping: shippingCost,
      total,
    };

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    const response = await fetch(`${supabaseUrl}/functions/v1/send-invoice-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`,
      },
      body: JSON.stringify(invoiceData),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Email function returned error:', error);

      if (eventId) {
        await supabase
          .from('webhook_events')
          .update({
            email_sent: false,
            email_error: `Email function error (${response.status}): ${error}`
          })
          .eq('event_id', eventId);
      }

      return { success: false, error };
    }

    const result = await response.json();
    console.log('Email sent successfully:', result);

    if (eventId) {
      await supabase
        .from('webhook_events')
        .update({
          email_sent: true,
          resend_email_id: result.emailId
        })
        .eq('event_id', eventId);
    }

    return { success: true };
  } catch (error: any) {
    console.error('ERROR in sendInvoiceEmail:', error);

    if (eventId) {
      await supabase
        .from('webhook_events')
        .update({
          email_sent: false,
          email_error: `Exception: ${error.message}`
        })
        .eq('event_id', eventId);
    }

    return { success: false, error: error.message };
  }
}

export async function sendMetaCAPIEvent(
  stripeSession: StripeSessionInfo,
  checkoutData: { event_id?: string; coupon_code?: string; cart_data?: any[] },
  orderReference: string
): Promise<void> {
  try {
    const eventId = checkoutData.event_id;
    if (!eventId) {
      console.log('[Meta CAPI] No event_id found, skipping');
      return;
    }

    const cartData = checkoutData.cart_data || [];
    const contents = cartData.map((item: any) => ({
      id: item.productType || item.productName || 'product',
      quantity: item.quantity || 1,
      item_price: item.price || 0,
    }));

    const payload = {
      eventId,
      orderId: orderReference,
      value: (stripeSession.amount_total || 0) / 100,
      currency: (stripeSession.currency || 'usd').toUpperCase(),
      email: stripeSession.customer_details?.email || '',
      contents,
      couponCode: checkoutData.coupon_code || undefined,
    };

    console.log('[Meta CAPI] Sending Purchase event:', payload);

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    const response = await fetch(`${supabaseUrl}/functions/v1/meta-capi`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${supabaseServiceKey}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (response.ok) {
      console.log('[Meta CAPI] Success:', result);
    } else {
      console.error('[Meta CAPI] Failed:', result);
    }
  } catch (error: any) {
    console.error('[Meta CAPI] Exception:', error.message);
  }
}
