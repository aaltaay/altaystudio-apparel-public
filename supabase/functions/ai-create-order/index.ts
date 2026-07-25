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
}

interface Product {
  productId: string;
  productName: string;
  basePrice: number;
  sizeQuantities: Record<string, number>;
}

interface CartSnapshot {
  products: Product[];
  color: { name: string; hexCode: string; priceAdjustment: number } | null;
  printType: { name: string; surcharge: number; placements: string[] } | null;
  artwork: Array<{ filename: string; storagePath: string; placement: string; publicUrl?: string }>;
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

interface CreateOrderRequest {
  draftId: string;
  token: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
}

function generateOrderReference(prefix: string = 'AI'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = `${prefix}-`;
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function calculateTotalQuantity(products: Product[]): number {
  return products.reduce((sum, product) => {
    return sum + Object.values(product.sizeQuantities).reduce((s, qty) => s + qty, 0);
  }, 0);
}

function aggregateSizes(products: Product[]): Record<string, number> {
  const sizes: Record<string, number> = {};
  products.forEach(product => {
    Object.entries(product.sizeQuantities).forEach(([size, qty]) => {
      if (qty > 0) {
        sizes[size] = (sizes[size] || 0) + qty;
      }
    });
  });
  return sizes;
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

    const { draftId, token, customerEmail, customerName, customerPhone }: CreateOrderRequest = await req.json();

    if (!draftId || !token) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing draftId or token' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from('order_assistant_drafts')
      .select('*')
      .eq('id', draftId)
      .eq('token', token)
      .maybeSingle();

    if (draftError || !draft) {
      return new Response(
        JSON.stringify({ success: false, error: 'Draft not found or invalid token' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const draftData = draft.draft_data;
    if (!draftData || !draftData.products || draftData.products.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'Draft has no products' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const totalQuantity = calculateTotalQuantity(draftData.products);
    if (totalQuantity === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'No quantities selected' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: sizes } = await supabase.from('sizes').select('name, surcharge');
    const sizeMap = new Map(sizes?.map(s => [s.name, s.surcharge]) || []);

    let subtotal = 0;
    for (const product of draftData.products) {
      for (const [sizeName, qty] of Object.entries(product.sizeQuantities)) {
        if (qty > 0) {
          const sizeSurcharge = sizeMap.get(sizeName) || 0;
          const printSurcharge = draftData.printType?.surcharge || 0;
          const colorAdjustment = draftData.color?.priceAdjustment || 0;
          const basePrice = product.basePrice + printSurcharge + colorAdjustment + sizeSurcharge;
          subtotal += basePrice * (qty as number);
        }
      }
    }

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

    let shippingCost = 0;
    if (draftData.deliveryMethod === 'shipping') {
      shippingCost = discountedSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    }

    const total = discountedSubtotal + shippingCost;

    const cartSnapshot: CartSnapshot = {
      products: draftData.products,
      color: draftData.color,
      printType: draftData.printType,
      artwork: draftData.artwork || [],
      specialInstructions: draftData.specialInstructions || '',
      deliveryMethod: draftData.deliveryMethod || 'pickup',
      shippingAddress: draftData.shippingAddress,
      pricing: {
        subtotal,
        discountPercent: Math.round(discountPercent),
        discountAmount,
        shipping: shippingCost,
        total,
      },
    };

    let orderReference: string;
    let attempts = 0;
    const maxAttempts = 5;

    while (attempts < maxAttempts) {
      orderReference = generateOrderReference('AI');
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

    const firstProduct = draftData.products[0];
    const productTypeSummary = draftData.products.length > 1
      ? `${firstProduct.productName} + ${draftData.products.length - 1} more`
      : firstProduct.productName;

    const aggregatedSizes = aggregateSizes(draftData.products);

    const lineItems = draftData.products.map((product: Product) => ({
      productName: product.productName,
      printType: draftData.printType?.name || 'Blank',
      color: draftData.color?.name || 'Unknown',
      quantity: Object.values(product.sizeQuantities).reduce((s, q) => s + q, 0),
      sizeQuantities: Object.entries(product.sizeQuantities)
        .filter(([, qty]) => qty > 0)
        .map(([size, quantity]) => ({ size, quantity })),
    }));

    const shippingAddress = draftData.shippingAddress ? {
      name: draftData.shippingAddress.name,
      street: [draftData.shippingAddress.line1, draftData.shippingAddress.line2].filter(Boolean).join(', '),
      city: draftData.shippingAddress.city,
      state: draftData.shippingAddress.state,
      zip: draftData.shippingAddress.postalCode,
      phone: draftData.shippingAddress.phone,
    } : null;

    const adminOrderData = {
      order_reference: orderReference!,
      order_date: new Date().toISOString(),
      customer_name: customerName || draftData.customerName || 'Customer',
      customer_email: customerEmail || draftData.customerEmail || '',
      customer_phone: customerPhone || draftData.customerPhone || null,
      product_type: productTypeSummary,
      quantity: totalQuantity,
      color: draftData.color?.name || 'Unknown',
      sizes: aggregatedSizes,
      print_location: draftData.printType?.name || 'Blank',
      print_type: draftData.printType?.name || null,
      shipping_method: draftData.deliveryMethod,
      shipping_address: shippingAddress,
      order_status: 'order_received',
      production_status: 'not_started',
      sla_start_date: new Date().toISOString(),
      total_amount: total,
      special_instructions: draftData.specialInstructions || null,
      line_items: lineItems,
      payment_status: 'unpaid',
      cart_snapshot: cartSnapshot,
      expires_at: expiresAt.toISOString(),
      order_type: 'custom',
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

    if (draftData.artwork && draftData.artwork.length > 0) {
      for (const artwork of draftData.artwork) {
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
      notes: 'AI order created - awaiting payment',
    });

    await supabase
      .from('order_assistant_drafts')
      .update({
        status: 'order_created',
        order_reference: orderReference!,
        updated_at: new Date().toISOString(),
      })
      .eq('id', draftId);

    const baseUrl = Deno.env.get('SITE_URL') || 'https://demo-apparel.example.com';
    const orderUrl = `${baseUrl}/order/${orderReference!}`;

    return new Response(
      JSON.stringify({
        success: true,
        orderReference: orderReference!,
        orderUrl,
        orderId: adminOrder.id,
        pricing: cartSnapshot.pricing,
        expiresAt: expiresAt.toISOString(),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('AI create order error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
