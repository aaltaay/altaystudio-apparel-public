import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';
import { PRICING_CONFIG, getDiscountPercent } from '../_shared/pricing.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function generateOrderReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = 'ALT-';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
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
      throw new Error('Stripe secret key not configured. Visit https://bolt.new/setup/stripe to configure.');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { draftId, token } = await req.json();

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

    if (!draftData.products || draftData.products.length === 0) {
      return new Response(
        JSON.stringify({ success: false, error: 'No products in order' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: sizes } = await supabase.from('sizes').select('name, surcharge');
    const sizeMap = new Map(sizes?.map(s => [s.name, s.surcharge]) || []);

    let totalQuantity = 0;
    let subtotal = 0;
    const lineItemsForStripe: Array<{
      price_data: {
        currency: string;
        product_data: { name: string; description: string };
        unit_amount: number;
      };
      quantity: number;
    }> = [];

    for (const product of draftData.products) {
      for (const [sizeName, qty] of Object.entries(product.sizeQuantities)) {
        if ((qty as number) > 0) {
          totalQuantity += qty as number;
          const sizeSurcharge = sizeMap.get(sizeName) || 0;
          const printSurcharge = draftData.printType?.surcharge || 0;
          const colorAdjustment = draftData.color?.priceAdjustment || 0;
          const unitPrice = product.basePrice + printSurcharge + colorAdjustment + sizeSurcharge;
          subtotal += unitPrice * (qty as number);

          lineItemsForStripe.push({
            price_data: {
              currency: 'usd',
              product_data: {
                name: `${product.productName} - ${draftData.printType?.name || 'Blank'}`,
                description: `Color: ${draftData.color?.name || 'Not specified'}, Size: ${sizeName}`,
              },
              unit_amount: Math.round(unitPrice * 100),
            },
            quantity: qty as number,
          });
        }
      }
    }

    const discountPercent = getDiscountPercent(totalQuantity);
    const discountAmount = subtotal * (discountPercent / 100);
    const discountedSubtotal = subtotal - discountAmount;

    let shippingCost = 0;
    if (draftData.deliveryMethod === 'shipping') {
      shippingCost = discountedSubtotal >= PRICING_CONFIG.FREE_SHIPPING_THRESHOLD ? 0 : PRICING_CONFIG.STANDARD_SHIPPING_FEE;
    }

    if (shippingCost > 0) {
      lineItemsForStripe.push({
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

    const cartData = draftData.products.map((product: { productId: string; productName: string; sizeQuantities: Record<string, number> }) => ({
      id: product.productId,
      productName: product.productName,
      productType: product.productName,
      printType: draftData.printType?.name || 'Blank',
      color: draftData.color?.name || 'Not specified',
      size: Object.entries(product.sizeQuantities)
        .filter(([, qty]) => (qty as number) > 0)
        .map(([size, qty]) => `${size}(${qty})`)
        .join(', '),
      quantity: Object.values(product.sizeQuantities).reduce((sum, qty) => sum + (qty as number), 0),
      price: subtotal / totalQuantity,
      notes: draftData.specialInstructions || '',
      artworkFiles: draftData.artwork || [],
      sizeQuantities: Object.entries(product.sizeQuantities)
        .filter(([, qty]) => (qty as number) > 0)
        .map(([size, qty]) => ({
          size,
          quantity: qty,
          surcharge: sizeMap.get(size) || 0,
        })),
    }));

    const artworkCount = draftData.artwork?.length || 0;

    const { data: sessionRecord, error: dbError } = await supabase
      .from('checkout_sessions')
      .insert({
        cart_data: cartData,
        delivery_method: draftData.deliveryMethod || 'pickup',
        pickup_location: draftData.deliveryMethod === 'pickup' ? 'demo-city' : null,
        item_count: draftData.products.length,
        artwork_count: artworkCount,
        items_subtotal: discountedSubtotal,
        shipping_cost: shippingCost,
      })
      .select('id')
      .single();

    if (dbError || !sessionRecord) {
      console.error('Failed to persist checkout session:', dbError);
      throw new Error('Failed to create checkout session record');
    }

    const stripe = new Stripe(stripeSecret, { apiVersion: '2024-11-20.acacia' });

    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      payment_method_types: ['card'],
      line_items: lineItemsForStripe,
      mode: 'payment',
      success_url: `${req.headers.get('origin')}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.get('origin')}/order_assistant`,
      metadata: {
        session_db_id: sessionRecord.id,
        draft_id: draftId,
        item_count: draftData.products.length.toString(),
        artwork_count: artworkCount.toString(),
        delivery_method: draftData.deliveryMethod || 'pickup',
        source: 'order_assistant',
      },
      phone_number_collection: { enabled: true },
    };

    if (discountAmount > 0) {
      const stripeCoupon = await stripe.coupons.create({
        amount_off: Math.round(discountAmount * 100),
        currency: 'usd',
        duration: 'once',
        name: `${Math.round(discountPercent)}% volume discount`,
      });
      sessionConfig.discounts = [{ coupon: stripeCoupon.id }];
    }

    if (draftData.deliveryMethod === 'shipping') {
      sessionConfig.shipping_address_collection = { allowed_countries: ['US'] };
    }

    if (draftData.customerEmail) {
      sessionConfig.customer_email = draftData.customerEmail;
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    await supabase
      .from('checkout_sessions')
      .update({ stripe_session_id: session.id })
      .eq('id', sessionRecord.id);

    await supabase
      .from('order_assistant_drafts')
      .update({ status: 'converted', updated_at: new Date().toISOString() })
      .eq('id', draftId);

    return new Response(
      JSON.stringify({
        success: true,
        url: session.url,
        sessionId: session.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Order assistant checkout error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
