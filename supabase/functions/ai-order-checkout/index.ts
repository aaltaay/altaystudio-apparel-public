import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { PRICING_CONFIG } from '../_shared/pricing.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface CartProduct {
  productId: string;
  productName: string;
  basePrice: number;
  sizeQuantities: Record<string, number>;
}

interface CartSnapshot {
  products: CartProduct[];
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

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    if (!stripeSecret) {
      throw new Error('Stripe secret key not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const stripe = new Stripe(stripeSecret, { apiVersion: '2024-11-20.acacia' });

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { orderReference } = await req.json();

    if (!orderReference) {
      return new Response(
        JSON.stringify({ success: false, error: 'Order reference is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: order, error: orderError } = await supabase
      .from('admin_orders')
      .select('*')
      .eq('order_reference', orderReference.toUpperCase())
      .maybeSingle();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ success: false, error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (order.payment_status === 'paid') {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Order has already been paid',
          alreadyPaid: true
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (order.expires_at && new Date(order.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'This order has expired. Please start a new order.',
          expired: true
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const cartSnapshot: CartSnapshot = order.cart_snapshot;
    if (!cartSnapshot || !cartSnapshot.products || cartSnapshot.products.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'Order has no cart data' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: sizes } = await supabase.from('sizes').select('name, surcharge');
    const sizeMap = new Map(sizes?.map(s => [s.name, s.surcharge]) || []);

    const stripeLineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];

    for (const product of cartSnapshot.products) {
      for (const [sizeName, qty] of Object.entries(product.sizeQuantities)) {
        if (qty > 0) {
          const sizeSurcharge = sizeMap.get(sizeName) || 0;
          const printSurcharge = cartSnapshot.printType?.surcharge || 0;
          const colorAdjustment = cartSnapshot.color?.priceAdjustment || 0;
          const unitPrice = product.basePrice + printSurcharge + colorAdjustment + sizeSurcharge;

          stripeLineItems.push({
            price_data: {
              currency: 'usd',
              product_data: {
                name: `${product.productName} - ${cartSnapshot.printType?.name || 'Blank'}`,
                description: `Color: ${cartSnapshot.color?.name || 'N/A'}, Size: ${sizeName}`,
              },
              unit_amount: Math.round(unitPrice * 100),
            },
            quantity: qty as number,
          });
        }
      }
    }

    if (cartSnapshot.pricing.shipping > 0) {
      stripeLineItems.push({
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'Standard Shipping',
            description: 'Domestic shipping within the United States',
          },
          unit_amount: Math.round(cartSnapshot.pricing.shipping * 100),
        },
        quantity: 1,
      });
    }

    const cartData = cartSnapshot.products.map(product => ({
      productName: product.productName,
      productType: product.productName,
      printType: cartSnapshot.printType?.name || 'Blank',
      color: cartSnapshot.color?.name || 'Unknown',
      sizeQuantities: Object.entries(product.sizeQuantities)
        .filter(([, qty]) => qty > 0)
        .map(([size, quantity]) => ({ size, quantity })),
      artworkFiles: cartSnapshot.artwork.map(a => ({
        filename: a.filename,
        storagePath: a.storagePath,
        placement: a.placement,
      })),
    }));

    const { data: checkoutSession, error: checkoutError } = await supabase
      .from('checkout_sessions')
      .insert({
        cart_data: cartData,
        delivery_method: cartSnapshot.deliveryMethod,
        pickup_location: null,
        item_count: cartSnapshot.products.length,
        artwork_count: cartSnapshot.artwork.length,
        items_subtotal: cartSnapshot.pricing.subtotal,
        shipping_cost: cartSnapshot.pricing.shipping,
      })
      .select('id')
      .single();

    if (checkoutError || !checkoutSession) {
      console.error('Failed to create checkout session:', checkoutError);
      throw new Error('Failed to prepare checkout');
    }

    const origin = req.headers.get('origin') || 'https://demo-apparel.example.com';

    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ['card'],
      line_items: stripeLineItems,
      mode: 'payment',
      success_url: `${origin}/order/${orderReference}?payment=success`,
      cancel_url: `${origin}/order/${orderReference}?payment=cancelled`,
      metadata: {
        session_db_id: checkoutSession.id,
        ai_order_reference: orderReference,
        is_ai_order: 'true',
        item_count: cartSnapshot.products.length.toString(),
        delivery_method: cartSnapshot.deliveryMethod,
        shipping_cost: cartSnapshot.pricing.shipping.toFixed(2),
      },
      phone_number_collection: {
        enabled: true,
      },
      customer_email: order.customer_email || undefined,
    };

    if (cartSnapshot.pricing.discountAmount > 0) {
      const stripeCoupon = await stripe.coupons.create({
        amount_off: Math.round(cartSnapshot.pricing.discountAmount * 100),
        currency: 'usd',
        duration: 'once',
        name: `${cartSnapshot.pricing.discountPercent}% volume discount`,
      });
      sessionConfig.discounts = [{ coupon: stripeCoupon.id }];
    }

    if (cartSnapshot.deliveryMethod === 'shipping') {
      sessionConfig.shipping_address_collection = {
        allowed_countries: ['US'],
      };
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    await supabase
      .from('checkout_sessions')
      .update({ stripe_session_id: session.id })
      .eq('id', checkoutSession.id);

    return new Response(
      JSON.stringify({
        success: true,
        sessionId: session.id,
        url: session.url,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('AI order checkout error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
