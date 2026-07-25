import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import {
  finalizeOrderFromSession,
  sendInvoiceEmailForOrder,
  sendMetaCAPIEvent,
  type StripeSessionInfo,
} from '../_shared/order-finalize.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY')!;
const stripe = new Stripe(stripeSecret, {
  apiVersion: '2024-11-20.acacia',
  appInfo: {
    name: 'Bolt Integration',
    version: '1.0.0',
  },
});

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get('session_id');

    if (!sessionId) {
      return new Response(
        JSON.stringify({ error: 'session_id is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('=== COMPLETE CHECKOUT CALLED ===');
    console.log('Session ID:', sessionId);

    const { data: existingOrder, error: lookupError } = await supabase
      .from('admin_orders')
      .select('order_reference')
      .eq('checkout_session_id', sessionId)
      .maybeSingle();

    if (existingOrder?.order_reference) {
      console.log('Order already exists:', existingOrder.order_reference);
      return new Response(
        JSON.stringify({
          success: true,
          order_reference: existingOrder.order_reference,
          already_processed: true,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Fetching session from Stripe...');
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['customer_details', 'shipping_details'],
    });

    console.log('Stripe session retrieved:');
    console.log('- Payment Status:', session.payment_status);
    console.log('- Mode:', session.mode);
    console.log('- Amount Total:', session.amount_total);

    if (session.payment_status !== 'paid') {
      console.log('Payment not completed yet');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Payment not completed',
          payment_status: session.payment_status,
        }),
        {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (session.mode !== 'payment') {
      console.log('Not a one-time payment session');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Invalid session mode',
          mode: session.mode,
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const isAiOrder = session.metadata?.is_ai_order === 'true';
    if (isAiOrder) {
      const aiOrderRef = session.metadata?.ai_order_reference;
      if (aiOrderRef) {
        const { data: aiOrder } = await supabase
          .from('admin_orders')
          .select('order_reference, payment_status')
          .eq('order_reference', aiOrderRef.toUpperCase())
          .maybeSingle();

        if (aiOrder) {
          console.log('AI order found:', aiOrder.order_reference);
          return new Response(
            JSON.stringify({
              success: true,
              order_reference: aiOrder.order_reference,
              already_processed: aiOrder.payment_status === 'paid',
            }),
            {
              status: 200,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          );
        }
      }
    }

    const sessionDbId = session.metadata?.session_db_id;
    if (!sessionDbId) {
      console.error('No session_db_id in metadata');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Missing checkout session data',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Creating order from session...');
    const stripeSessionInfo: StripeSessionInfo = {
      id: session.id,
      amount_total: session.amount_total,
      amount_subtotal: session.amount_subtotal,
      currency: session.currency,
      customer_details: session.customer_details ? {
        name: session.customer_details.name,
        email: session.customer_details.email,
        phone: session.customer_details.phone,
      } : null,
      shipping_details: session.shipping_details ? {
        name: session.shipping_details.name,
        address: session.shipping_details.address ? {
          line1: session.shipping_details.address.line1,
          line2: session.shipping_details.address.line2,
          city: session.shipping_details.address.city,
          state: session.shipping_details.address.state,
          postal_code: session.shipping_details.address.postal_code,
          country: session.shipping_details.address.country,
        } : null,
      } : null,
      metadata: session.metadata,
    };

    const checkoutData = await finalizeOrderFromSession(
      supabase,
      sessionDbId,
      stripeSessionInfo
    );

    if (!checkoutData.orderReference) {
      console.error('Failed to create order');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Failed to create order',
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Order created:', checkoutData.orderReference);

    if (!checkoutData.alreadyProcessed) {
      console.log('Sending invoice email...');
      await sendInvoiceEmailForOrder(
        supabase,
        stripeSessionInfo,
        checkoutData.orderReference
      );

      if (checkoutData.event_id) {
        console.log('Sending Meta CAPI event...');
        await sendMetaCAPIEvent(stripeSessionInfo, checkoutData, checkoutData.orderReference);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        order_reference: checkoutData.orderReference,
        already_processed: checkoutData.alreadyProcessed || false,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('Error in complete-checkout:', error);
    console.error('Stack:', error.stack);

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Internal server error',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
