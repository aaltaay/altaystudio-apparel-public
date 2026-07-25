import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface SizeQuantity {
  size: string;
  quantity: number;
  surcharge: number;
}

interface ProductBreakdown {
  productId: string;
  productName: string;
  basePrice: number;
  sizeQuantities: SizeQuantity[];
}

interface CartItem {
  id: string;
  productType: string;
  printType: string;
  color: string;
  colorHex?: string;
  size: string;
  quantity: number;
  price: number;
  artworkFiles?: Array<{ filename: string; storagePath: string; placement: string }>;
  artwork?: Array<{ previewUrl: string; storagePath?: string; placement: string }>;
  productBreakdown?: ProductBreakdown[];
  sizeQuantities?: SizeQuantity[];
  colorAdjustment?: number;
  printSurcharge?: number;
  orderType?: 'store' | 'custom';
}

interface CartSnapshot {
  products: Array<{
    productId: string;
    productName: string;
    basePrice: number;
    sizeQuantities: Record<string, number>;
  }>;
  color: { name: string; hexCode: string; priceAdjustment: number } | null;
  printType: { name: string; surcharge: number; placements: string[] } | null;
  artwork: Array<{ filename: string; storagePath: string; placement: string }>;
  specialInstructions: string;
  deliveryMethod: 'pickup' | 'shipping';
  shippingAddress: {
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
  } | null;
  pricing: {
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    shipping: number;
    total: number;
  };
}

interface UTMParams {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
}

interface PayLaterRequest {
  cart: CartItem[];
  deliveryMethod: 'pickup' | 'shipping';
  shippingAddress?: {
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    postalCode: string;
  };
  customerEmail: string;
  customerName?: string;
  specialInstructions?: string;
  couponCode?: string;
  couponDiscountPercent?: number;
  utmParams?: UTMParams;
}

function generateOrderReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'AS-';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function calculateTotalQuantity(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.quantity, 0);
}

function aggregateSizes(cart: CartItem[]): Record<string, number> {
  const sizes: Record<string, number> = {};
  cart.forEach(item => {
    if (item.sizeQuantities) {
      item.sizeQuantities.forEach(sq => {
        if (sq.quantity > 0) {
          sizes[sq.size] = (sizes[sq.size] || 0) + sq.quantity;
        }
      });
    } else if (item.productBreakdown) {
      item.productBreakdown.forEach(pb => {
        pb.sizeQuantities.forEach(sq => {
          if (sq.quantity > 0) {
            sizes[sq.size] = (sizes[sq.size] || 0) + sq.quantity;
          }
        });
      });
    } else {
      sizes[item.size] = (sizes[item.size] || 0) + item.quantity;
    }
  });
  return sizes;
}

function determineOrderType(cart: CartItem[]): 'store' | 'custom' | 'mixed' {
  const storeItems = cart.filter(item => item.orderType === 'store');
  const customItems = cart.filter(item => item.orderType !== 'store');

  if (storeItems.length > 0 && customItems.length === 0) {
    return 'store';
  } else if (storeItems.length > 0 && customItems.length > 0) {
    return 'mixed';
  }
  return 'custom';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body: PayLaterRequest = await req.json();
    const { cart, deliveryMethod, shippingAddress, customerEmail, customerName, specialInstructions, couponCode, couponDiscountPercent, utmParams } = body;

    if (!cart || cart.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'Cart is empty' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!customerEmail) {
      return new Response(
        JSON.stringify({ success: false, error: 'Customer email is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: sizes } = await supabase.from('sizes').select('name, surcharge');
    const sizeMap = new Map(sizes?.map(s => [s.name, s.surcharge]) || []);

    const { data: printTypes } = await supabase.from('print_types').select('name, surcharge, placements');
    const printTypeMap = new Map(printTypes?.map(p => [p.name, p]) || []);

    let subtotal = 0;
    const products: CartSnapshot['products'] = [];
    let printTypeInfo: CartSnapshot['printType'] = null;
    let colorInfo: CartSnapshot['color'] = null;
    const allArtwork: CartSnapshot['artwork'] = [];

    for (const item of cart) {
      if (!printTypeInfo && item.printType) {
        const pt = printTypeMap.get(item.printType);
        if (pt) {
          printTypeInfo = {
            name: pt.name,
            surcharge: pt.surcharge,
            placements: pt.placements || [],
          };
        }
      }

      if (!colorInfo && item.color) {
        colorInfo = {
          name: item.color,
          hexCode: item.colorHex || '#000000',
          priceAdjustment: item.colorAdjustment || 0,
        };
      }

      if (item.artwork) {
        item.artwork.forEach(art => {
          if (art.storagePath) {
            allArtwork.push({
              filename: art.storagePath.split('/').pop() || 'artwork',
              storagePath: art.storagePath,
              placement: art.placement || 'front',
            });
          }
        });
      }

      if (item.artworkFiles) {
        item.artworkFiles.forEach(art => {
          if (art.storagePath) {
            allArtwork.push({
              filename: art.filename,
              storagePath: art.storagePath,
              placement: art.placement || 'front',
            });
          }
        });
      }

      if (item.productBreakdown && item.productBreakdown.length > 0) {
        for (const pb of item.productBreakdown) {
          const sizeQuantities: Record<string, number> = {};
          pb.sizeQuantities.forEach(sq => {
            if (sq.quantity > 0) {
              sizeQuantities[sq.size] = sq.quantity;
              const sizeSurcharge = sizeMap.get(sq.size) || 0;
              const printSurcharge = item.printSurcharge || 0;
              const colorAdjust = item.colorAdjustment || 0;
              const unitPrice = pb.basePrice + printSurcharge + colorAdjust + sizeSurcharge;
              subtotal += unitPrice * sq.quantity;
            }
          });

          if (Object.keys(sizeQuantities).length > 0) {
            products.push({
              productId: pb.productId,
              productName: pb.productName,
              basePrice: pb.basePrice,
              sizeQuantities,
            });
          }
        }
      } else if (item.sizeQuantities && item.sizeQuantities.length > 0) {
        const sizeQuantities: Record<string, number> = {};
        item.sizeQuantities.forEach(sq => {
          if (sq.quantity > 0) {
            sizeQuantities[sq.size] = sq.quantity;
            const sizeSurcharge = sizeMap.get(sq.size) || sq.surcharge || 0;
            const printSurcharge = item.printSurcharge || 0;
            const colorAdjust = item.colorAdjustment || 0;
            const basePrice = item.price - printSurcharge - colorAdjust - sizeSurcharge;
            const unitPrice = basePrice + printSurcharge + colorAdjust + sizeSurcharge;
            subtotal += unitPrice * sq.quantity;
          }
        });

        if (Object.keys(sizeQuantities).length > 0) {
          products.push({
            productId: item.id,
            productName: item.productType,
            basePrice: item.price - (item.printSurcharge || 0) - (item.colorAdjustment || 0),
            sizeQuantities,
          });
        }
      } else {
        subtotal += item.price * item.quantity;
        products.push({
          productId: item.id,
          productName: item.productType,
          basePrice: item.price,
          sizeQuantities: { [item.size]: item.quantity },
        });
      }
    }

    const totalQuantity = calculateTotalQuantity(cart);
    const MAX_DISCOUNT_PERCENT = 20;
    const MAX_DISCOUNT_QUANTITY = 30;
    const FREE_SHIPPING_THRESHOLD = 100;
    const STANDARD_SHIPPING_FEE = 10.99;

    const getDiscountPercent = (quantity: number): number => {
      if (quantity <= 1) return 0;
      if (quantity >= MAX_DISCOUNT_QUANTITY) return MAX_DISCOUNT_PERCENT;
      return ((quantity - 1) / (MAX_DISCOUNT_QUANTITY - 1)) * MAX_DISCOUNT_PERCENT;
    };

    const discountPercent = getDiscountPercent(totalQuantity);
    const discountAmount = subtotal * (discountPercent / 100);
    const discountedSubtotal = subtotal - discountAmount;

    let couponDiscount = 0;
    if (couponDiscountPercent && couponDiscountPercent > 0) {
      const highestPrice = Math.max(...cart.map(item => item.price));
      couponDiscount = highestPrice * (couponDiscountPercent / 100);
    }

    const afterCoupon = discountedSubtotal - couponDiscount;

    let shippingCost = 0;
    if (deliveryMethod === 'shipping') {
      shippingCost = afterCoupon >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    }

    const total = afterCoupon + shippingCost;

    const cartSnapshot: CartSnapshot = {
      products,
      color: colorInfo,
      printType: printTypeInfo,
      artwork: allArtwork,
      specialInstructions: specialInstructions || '',
      deliveryMethod,
      shippingAddress: shippingAddress || null,
      pricing: {
        subtotal,
        discountPercent: Math.round(discountPercent),
        discountAmount: discountAmount + couponDiscount,
        shipping: shippingCost,
        total,
      },
    };

    let orderReference: string = '';
    let attempts = 0;
    const maxAttempts = 5;

    while (attempts < maxAttempts) {
      orderReference = generateOrderReference();
      const { data: existing } = await supabase
        .from('admin_orders')
        .select('id')
        .eq('order_reference', orderReference)
        .maybeSingle();

      if (!existing) break;
      attempts++;
    }

    if (attempts >= maxAttempts) {
      throw new Error('Failed to generate unique order reference');
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const firstProduct = products[0];
    const productTypeSummary = products.length > 1
      ? `${firstProduct.productName} + ${products.length - 1} more`
      : firstProduct.productName;

    const aggregatedSizes = aggregateSizes(cart);

    const lineItems = products.map(product => ({
      productName: product.productName,
      printType: printTypeInfo?.name || 'Blank',
      color: colorInfo?.name || 'Unknown',
      quantity: Object.values(product.sizeQuantities).reduce((s, q) => s + q, 0),
      sizeQuantities: Object.entries(product.sizeQuantities)
        .filter(([, qty]) => qty > 0)
        .map(([size, quantity]) => ({ size, quantity })),
    }));

    const shippingAddressForDb = shippingAddress ? {
      name: shippingAddress.name,
      street: [shippingAddress.line1, shippingAddress.line2].filter(Boolean).join(', '),
      city: shippingAddress.city,
      state: shippingAddress.state,
      zip: shippingAddress.postalCode,
      phone: shippingAddress.phone,
    } : null;

    const orderType = determineOrderType(cart);

    const adminOrderData = {
      order_reference: orderReference,
      order_date: new Date().toISOString(),
      customer_name: customerName || shippingAddress?.name || customerEmail.split('@')[0],
      customer_email: customerEmail,
      customer_phone: shippingAddress?.phone || null,
      product_type: productTypeSummary,
      quantity: totalQuantity,
      color: colorInfo?.name || 'Unknown',
      sizes: aggregatedSizes,
      print_location: printTypeInfo?.name || 'Blank',
      print_type: printTypeInfo?.name || null,
      shipping_method: deliveryMethod,
      shipping_address: shippingAddressForDb,
      order_status: 'order_received',
      production_status: 'not_started',
      sla_start_date: new Date().toISOString(),
      total_amount: total,
      coupon_code: couponCode || null,
      discount_amount: discountAmount + couponDiscount,
      special_instructions: specialInstructions || null,
      line_items: lineItems,
      payment_status: 'unpaid',
      cart_snapshot: cartSnapshot,
      expires_at: expiresAt.toISOString(),
      order_type: orderType,
      utm_source: utmParams?.utm_source || null,
      utm_medium: utmParams?.utm_medium || null,
      utm_campaign: utmParams?.utm_campaign || null,
      utm_term: utmParams?.utm_term || null,
      utm_content: utmParams?.utm_content || null,
    };

    const { data: adminOrder, error: insertError } = await supabase
      .from('admin_orders')
      .insert(adminOrderData)
      .select('id')
      .single();

    if (insertError) {
      console.error('Failed to create admin order:', insertError);
      return new Response(
        JSON.stringify({ success: false, error: 'Failed to create order' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (allArtwork.length > 0) {
      for (const artwork of allArtwork) {
        if (!artwork.storagePath) continue;

        await supabase.from('order_artwork').insert({
          order_id: adminOrder.id,
          file_type: 'customer_upload',
          storage_path: artwork.storagePath,
          file_name: artwork.filename || 'artwork',
          placement: artwork.placement || 'front',
        });
      }
    }

    await supabase.from('order_status_history').insert({
      order_id: adminOrder.id,
      previous_status: null,
      new_status: 'order_received',
      changed_by: 'system',
      notes: 'Pay Later order created - awaiting payment',
    });

    const baseUrl = Deno.env.get('SITE_URL') || 'https://demo-apparel.example.com';
    const orderUrl = `${baseUrl}/order/${orderReference}`;

    return new Response(
      JSON.stringify({
        success: true,
        orderReference,
        orderUrl,
        orderId: adminOrder.id,
        pricing: cartSnapshot.pricing,
        expiresAt: expiresAt.toISOString(),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Create pay later order error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
