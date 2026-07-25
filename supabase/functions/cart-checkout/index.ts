import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import {
  PRICING_CONFIG,
  getDiscountPercent,
  calculateProgressiveDiscount,
  calculateItemQuantity,
  calculateTotalQuantity,
  calculateCartSubtotal,
  calculateCartItemTotal,
  hasCustomPrint,
  type CartItem as SharedCartItem,
} from '../_shared/pricing.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ShippingAddress {
  name: string;
  phone?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
}

function generateOrderReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'ALT-';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}


function aggregateSizes(cartData: any[]): Record<string, number> {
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

function buildLineItems(cartData: any[]): any[] {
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

function getHighestPricedItemUnitPrice(cart: any[]): number {
  let highestPrice = 0;

  for (const item of cart) {
    const totalQuantity = calculateItemQuantity(item);
    if (totalQuantity === 0) continue;

    const itemTotal = item.price * item.quantity;
    const unitPrice = itemTotal / totalQuantity;

    if (unitPrice > highestPrice) {
      highestPrice = unitPrice;
    }
  }

  return highestPrice;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { cart, deliveryMethod, pickupLocation, couponCode, shippingAddress, customerEmail, customerName, customerPhone, eventId, utmParams } = await req.json();

    if (!cart || !Array.isArray(cart) || cart.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Cart is empty' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    let isFreeOrder = false;
    let couponId: string | null = null;
    let discountPercent: number | null = null;

    if (couponCode) {
      const { data: coupon, error: couponError } = await supabase
        .from('coupons')
        .select('id, code, discount_type, discount_percent, is_active, expires_at, usage_count, max_uses, applicable_products')
        .eq('code', couponCode.toUpperCase())
        .eq('is_active', true)
        .maybeSingle();

      if (!couponError && coupon) {
        if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
          console.log('Coupon expired:', coupon.code);
          return new Response(
            JSON.stringify({ error: 'This coupon has expired.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (coupon.max_uses && coupon.usage_count >= coupon.max_uses) {
          console.log('Coupon already used:', coupon.code);
          return new Response(
            JSON.stringify({ error: 'This coupon has already been used.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (coupon.applicable_products && Array.isArray(coupon.applicable_products)) {
          const allowedTypes = coupon.applicable_products as string[];
          const invalidItems = cart.filter((item: any) => {
            const productType = (item.productType || item.productName || '').toLowerCase().replace(/['\s]/g, '_');
            const normalizedType = productType.replace(/__+/g, '_');
            return !allowedTypes.some(allowed =>
              normalizedType === allowed || productType === allowed ||
              normalizedType.includes(allowed) || allowed.includes(normalizedType)
            );
          });

          if (invalidItems.length > 0) {
            const invalidNames = invalidItems.map((item: any) => item.productType || item.productName).join(', ');
            return new Response(
              JSON.stringify({ error: `This coupon is only valid for shirts. Please remove non-shirt items (${invalidNames}) from your cart.` }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        }

        if (coupon.discount_type === 'free') {
          isFreeOrder = true;
          couponId = coupon.id;
          console.log('Free order coupon validated:', coupon.code);
        } else if (coupon.discount_type === 'percent' && coupon.discount_percent) {
          if (coupon.discount_percent === 100) {
            isFreeOrder = true;
          } else {
            discountPercent = coupon.discount_percent;
          }
          couponId = coupon.id;
          console.log('Percentage coupon validated:', coupon.code, coupon.discount_percent + '%');
        }
      }
    }

    const totalQuantityAcrossCart = calculateTotalQuantity(cart);

    const hasPrintedItems = cart.some(
      (item: any) => (item.artwork && item.artwork.length > 0) || (item.artworkFiles && item.artworkFiles.length > 0)
    );

    const discountPercFromVolume = hasPrintedItems ? getDiscountPercent(totalQuantityAcrossCart) : 0;

    const itemsSubtotal = calculateCartSubtotal(cart);

    let shippingCost = 0;

    if (!isFreeOrder && deliveryMethod === 'shipping') {
      if (itemsSubtotal < PRICING_CONFIG.FREE_SHIPPING_THRESHOLD) {
        shippingCost = PRICING_CONFIG.STANDARD_SHIPPING_FEE;
      }
    }

    const cartData = cart.map((item: any) => ({
      id: item.id,
      productName: item.productType,
      productType: item.productType,
      printType: item.printType,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
      price: item.price,
      notes: item.notes || '',
      artworkFiles: item.artworkFiles || item.artwork || [],
      sizeQuantities: item.sizeQuantities || [],
      productBreakdown: item.productBreakdown || [],
      orderType: item.orderType || 'custom',
      storeProductId: item.storeProductId || null,
      storeProductSlug: item.storeProductSlug || null,
      productImage: item.productImage || null,
    }));

    const hasStoreItems = cart.some((item: any) => item.orderType === 'store');
    const hasCustomItems = cart.some((item: any) => item.orderType !== 'store');
    const orderType = hasStoreItems && !hasCustomItems ? 'store' : hasCustomItems && !hasStoreItems ? 'custom' : 'mixed';

    const artworkCount = cart.filter(
      (item: any) =>
        (item.artworkFiles && item.artworkFiles.length > 0) ||
        (item.artwork && item.artwork.length > 0)
    ).length;

    if (isFreeOrder) {
      console.log('Processing free order...');

      const orderRef = generateOrderReference();

      const { data: sessionRecord, error: dbError } = await supabase
        .from('checkout_sessions')
        .insert({
          cart_data: cartData,
          delivery_method: deliveryMethod || 'pickup',
          pickup_location: pickupLocation || null,
          item_count: cart.length,
          artwork_count: artworkCount,
          items_subtotal: itemsSubtotal,
          shipping_cost: 0,
          stripe_session_id: orderRef,
          event_id: eventId || null,
          coupon_code: couponCode || null,
          utm_source: utmParams?.utm_source || null,
          utm_medium: utmParams?.utm_medium || null,
          utm_campaign: utmParams?.utm_campaign || null,
          utm_term: utmParams?.utm_term || null,
          utm_content: utmParams?.utm_content || null,
        })
        .select('id')
        .single();

      if (dbError || !sessionRecord) {
        console.error('Failed to persist free order session:', dbError);
        throw new Error('Failed to create order record');
      }

      console.log('Free order session created:', sessionRecord.id);

      const hasArtwork = cartData.some((item: any) =>
        (item.artworkFiles && item.artworkFiles.length > 0)
      );

      const firstItem = cartData[0];
      const totalQuantity = calculateTotalQuantity(cartData);
      const sizes = aggregateSizes(cartData);
      const lineItems = buildLineItems(cartData);

      console.log('Order calculation:', {
        totalQuantity,
        sizes,
        lineItemsCount: lineItems.length,
      });

      const orderStatus = 'order_received';

      let formattedShippingAddress = null;
      if (deliveryMethod === 'shipping' && shippingAddress) {
        formattedShippingAddress = {
          name: shippingAddress.name || customerName || 'Customer',
          street: [shippingAddress.line1, shippingAddress.line2].filter(Boolean).join(', '),
          city: shippingAddress.city,
          state: shippingAddress.state,
          zip: shippingAddress.postalCode,
          phone: shippingAddress.phone || customerPhone || null,
        };
      }

      const allNotes = cartData
        .map((item: any) => item.notes)
        .filter(Boolean)
        .join('; ');

      const productTypeSummary = cartData.length > 1
        ? `${firstItem.productName || 'Unknown'} + ${cartData.length - 1} more`
        : firstItem.productName || 'Unknown';

      const adminOrderData = {
        checkout_session_id: orderRef,
        order_reference: orderRef,
        order_date: new Date().toISOString(),
        customer_name: customerName || shippingAddress?.name || 'Customer',
        customer_email: customerEmail || '',
        customer_phone: shippingAddress?.phone || customerPhone || null,
        product_type: productTypeSummary,
        quantity: totalQuantity,
        color: firstItem.color || 'Unknown',
        sizes,
        print_location: firstItem.printType || 'Blank',
        print_type: firstItem.printType,
        shipping_method: deliveryMethod || 'pickup',
        shipping_address: formattedShippingAddress,
        order_status: orderStatus,
        production_status: 'not_started',
        sla_start_date: new Date().toISOString(),
        total_amount: 0,
        coupon_code: couponCode,
        discount_amount: itemsSubtotal,
        special_instructions: allNotes || null,
        line_items: lineItems,
        order_type: orderType,
        utm_source: utmParams?.utm_source || null,
        utm_medium: utmParams?.utm_medium || null,
        utm_campaign: utmParams?.utm_campaign || null,
        utm_term: utmParams?.utm_term || null,
        utm_content: utmParams?.utm_content || null,
      };

      const { data: adminOrder, error: adminOrderError } = await supabase
        .from('admin_orders')
        .insert(adminOrderData)
        .select('id')
        .single();

      if (adminOrderError) {
        console.error('Failed to create admin order:', adminOrderError);
      } else {
        console.log('Admin order created:', adminOrder.id);

        let artworkRecordsCreated = 0;
        for (const item of cartData) {
          const artworkFiles = item.artworkFiles || [];
          console.log(`Processing item artwork: ${artworkFiles.length} files found`);

          for (const artwork of artworkFiles) {
            console.log('Artwork data:', JSON.stringify(artwork));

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

        await supabase
          .from('order_status_history')
          .insert({
            order_id: adminOrder.id,
            previous_status: null,
            new_status: orderStatus,
            changed_by: 'system',
            notes: 'Free order created',
          });
      }

      if (couponId) {
        const { data: couponData, error: fetchError } = await supabase
          .from('coupons')
          .select('usage_count')
          .eq('id', couponId)
          .single();

        if (fetchError) {
          console.error('Failed to fetch coupon usage count:', fetchError);
          throw new Error('Failed to track coupon usage. Please try again.');
        }

        const currentUsage = couponData?.usage_count || 0;
        const newUsage = currentUsage + 1;

        const { error: updateError } = await supabase
          .from('coupons')
          .update({ usage_count: newUsage })
          .eq('id', couponId);

        if (updateError) {
          console.error('Failed to increment coupon usage:', updateError);
          throw new Error('Failed to track coupon usage. Please try again.');
        }

        console.log(`Coupon usage incremented: ${currentUsage} -> ${newUsage}`);
      }

      const invoiceData = {
        orderReference: orderRef,
        customerEmail: customerEmail || 'customer@example.com',
        customerName: customerName || shippingAddress?.name || 'Valued Customer',
        customerPhone: shippingAddress?.phone || customerPhone || null,
        paymentStatus: 'Complimentary',
        orderDate: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
        cartItems: cartData,
        deliveryMethod: deliveryMethod || 'pickup',
        pickupLocation: pickupLocation || null,
        shippingAddress: deliveryMethod === 'shipping' && shippingAddress ? {
          name: shippingAddress.name || customerName || 'Customer',
          phone: shippingAddress.phone || customerPhone || null,
          line1: shippingAddress.line1,
          line2: shippingAddress.line2 || null,
          city: shippingAddress.city,
          state: shippingAddress.state,
          postal_code: shippingAddress.postalCode,
          country: 'US',
        } : null,
        subtotal: itemsSubtotal,
        designFee: 0,
        tax: 0,
        shipping: 0,
        total: 0,
        isComplimentary: true,
      };

      console.log('Sending complimentary order email...');

      try {
        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-invoice-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify(invoiceData),
        });

        if (emailResponse.ok) {
          console.log('Complimentary order email sent successfully');
        } else {
          const emailError = await emailResponse.text();
          console.error('Failed to send complimentary email:', emailError);
        }
      } catch (emailErr) {
        console.error('Error sending complimentary email:', emailErr);
      }

      return new Response(
        JSON.stringify({
          isFreeOrder: true,
          orderId: sessionRecord.id,
          orderReference: orderRef,
          success: true,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeSecret) {
      throw new Error('Stripe secret key not configured');
    }

    const stripe = new Stripe(stripeSecret, {
      apiVersion: '2024-11-20.acacia',
    });

    const stripeLineItems = cart.map((item: any) => {
      const itemTotal = calculateCartItemTotal(item, totalQuantityAcrossCart);
      const itemQty = calculateItemQuantity(item);
      const hasDiscount = discountPercFromVolume > 0 && hasCustomPrint(item);

      return {
        price_data: {
          currency: 'usd',
          product_data: {
            name: `${item.productType} - ${item.printType}`,
            description: `Color: ${item.color}, Qty: ${itemQty}${hasDiscount ? ` (${Math.round(discountPercFromVolume)}% volume discount applied)` : ''}`,
          },
          unit_amount: Math.round(itemTotal * 100),
        },
        quantity: 1,
      };
    });

    if (shippingCost > 0) {
      stripeLineItems.push({
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'Standard Shipping',
            description: 'Domestic shipping within the United States',
          },
          unit_amount: Math.round(shippingCost * 100),
        },
        quantity: 1,
      });
    }

    const highestItemUnitPrice = getHighestPricedItemUnitPrice(cart);
    const discountAmount = discountPercent ? (highestItemUnitPrice * discountPercent) / 100 : 0;

    const { data: sessionRecord, error: dbError } = await supabase
      .from('checkout_sessions')
      .insert({
        cart_data: cartData,
        delivery_method: deliveryMethod || 'pickup',
        pickup_location: pickupLocation || null,
        item_count: cart.length,
        artwork_count: artworkCount,
        items_subtotal: itemsSubtotal,
        shipping_cost: shippingCost,
        event_id: eventId || null,
        coupon_code: couponCode || null,
        utm_source: utmParams?.utm_source || null,
        utm_medium: utmParams?.utm_medium || null,
        utm_campaign: utmParams?.utm_campaign || null,
        utm_term: utmParams?.utm_term || null,
        utm_content: utmParams?.utm_content || null,
      })
      .select('id')
      .single();

    if (dbError || !sessionRecord) {
      console.error('Failed to persist checkout session:', dbError);
      throw new Error('Failed to create checkout session record: ' + JSON.stringify(dbError));
    }

    console.log('Checkout session persisted to database:', sessionRecord.id);

    const metadata: any = {
      session_db_id: sessionRecord.id,
      item_count: cart.length.toString(),
      artwork_count: artworkCount.toString(),
      has_artwork: hasPrintedItems.toString(),
      delivery_method: deliveryMethod || 'pickup',
      shipping_cost: shippingCost.toFixed(2),
      items_subtotal: itemsSubtotal.toFixed(2),
      order_type: orderType,
    };

    if (discountPercent) {
      metadata.discount_percent = discountPercent.toString();
      metadata.discount_amount = discountAmount.toFixed(2);
      metadata.coupon_code = couponCode;
    }

    if (deliveryMethod === 'pickup' && pickupLocation) {
      metadata.pickup_location = pickupLocation;
    }

    const metadataKeys = Object.keys(metadata);
    const metadataValues = Object.values(metadata).map(v => String(v));
    const maxValueLength = Math.max(...metadataValues.map(v => v.length));
    const totalMetadataSize = JSON.stringify(metadata).length;

    console.log(
      `checkout.preflight ok | meta_keys:${metadataKeys.length} | max_value_len:${maxValueLength} | payload_size:${(totalMetadataSize / 1024).toFixed(2)}KB | session:${sessionRecord.id}`
    );

    const oversizedFields = metadataKeys.filter((key, idx) => metadataValues[idx].length > 450);
    if (oversizedFields.length > 0) {
      console.error(
        `checkout.preflight FAILED | oversized_fields:[${oversizedFields.join(', ')}] | session:${sessionRecord.id}`
      );
      throw new Error('Checkout metadata validation failed: oversized fields detected');
    }

    const sessionConfig: any = {
      payment_method_types: ['card'],
      line_items: stripeLineItems,
      mode: 'payment',
      success_url: `${req.headers.get('origin')}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get('origin')}/`,
      metadata,
      phone_number_collection: {
        enabled: true,
      },
    };

    if (customerEmail) {
      sessionConfig.customer_email = customerEmail;
    }

    if (discountPercent && couponId && discountAmount > 0) {
      const stripeCoupon = await stripe.coupons.create({
        amount_off: Math.round(discountAmount * 100),
        currency: 'usd',
        duration: 'once',
        name: `${discountPercent}% off highest item - ${couponCode}`,
      });

      sessionConfig.discounts = [{ coupon: stripeCoupon.id }];
      console.log('Stripe coupon created:', stripeCoupon.id, `amount_off: $${discountAmount.toFixed(2)}`);

      const { data: couponData, error: fetchError } = await supabase
        .from('coupons')
        .select('usage_count')
        .eq('id', couponId)
        .single();

      if (!fetchError && couponData) {
        const currentUsage = couponData.usage_count || 0;
        await supabase
          .from('coupons')
          .update({ usage_count: currentUsage + 1 })
          .eq('id', couponId);
      }
    }

    if (deliveryMethod === 'shipping') {
      sessionConfig.shipping_address_collection = {
        allowed_countries: ['US'],
      };
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    const { error: updateError } = await supabase
      .from('checkout_sessions')
      .update({ stripe_session_id: session.id })
      .eq('id', sessionRecord.id);

    if (updateError) {
      console.error('Failed to update checkout session with Stripe ID:', updateError);
    }

    return new Response(
      JSON.stringify({ sessionId: session.id, url: session.url }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Checkout error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});