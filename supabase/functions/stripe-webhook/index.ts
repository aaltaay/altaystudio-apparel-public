import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';
import {
  finalizeOrderFromSession,
  sendInvoiceEmailForOrder,
  sendMetaCAPIEvent,
  generateOrderReference,
  type StripeSessionInfo,
  type CheckoutSessionData,
} from '../_shared/order-finalize.ts';

const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY')!;
const stripeWebhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
const stripe = new Stripe(stripeSecret, {
  apiVersion: '2024-11-20.acacia',
  appInfo: {
    name: 'Bolt Integration',
    version: '1.0.0',
  },
});

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve(async (req) => {
  console.log('=== STRIPE WEBHOOK CALLED ===');
  console.log('Timestamp:', new Date().toISOString());
  console.log('Method:', req.method);
  console.log('URL:', req.url);

  try {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }

    if (req.method === 'GET') {
      console.log('Health check requested');
      const health = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        environment: {
          hasStripeSecret: !!Deno.env.get('STRIPE_SECRET_KEY'),
          hasWebhookSecret: !!Deno.env.get('STRIPE_WEBHOOK_SECRET'),
          hasSupabaseUrl: !!Deno.env.get('SUPABASE_URL'),
          hasServiceKey: !!Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
          hasResendKey: !!Deno.env.get('RESEND_API_KEY'),
        }
      };
      console.log('Health check result:', health);
      return Response.json(health);
    }

    if (req.method !== 'POST') {
      console.error('Invalid method:', req.method);
      return new Response('Method not allowed', { status: 405 });
    }

    const signature = req.headers.get('stripe-signature');
    console.log('Stripe signature present:', !!signature);

    if (!signature) {
      console.error('No Stripe signature in headers');
      return new Response('No signature found', { status: 400 });
    }

    const body = await req.text();
    console.log('Request body length:', body.length);

    let event: Stripe.Event;

    if (stripeWebhookSecret) {
      try {
        event = await stripe.webhooks.constructEventAsync(body, signature, stripeWebhookSecret);
        console.log('Webhook signature verified successfully');
      } catch (error: any) {
        console.error('Webhook signature verification failed:', error.message);
        return new Response(`Webhook signature verification failed: ${error.message}`, { status: 400 });
      }
    } else {
      console.warn('STRIPE_WEBHOOK_SECRET not set - skipping signature verification');
      event = JSON.parse(body);
    }

    console.log('=== EVENT RECEIVED ===');
    console.log('Event ID:', event.id);
    console.log('Event Type:', event.type);
    console.log('Created:', new Date(event.created * 1000).toISOString());

    await handleEvent(event);

    console.log('Webhook processing completed successfully');
    return Response.json({ received: true, event_id: event.id });
  } catch (error: any) {
    console.error('ERROR processing webhook:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

async function handleEvent(event: Stripe.Event) {
  console.log('\n=== HANDLING EVENT ===');
  console.log('Event Type:', event.type);

  const stripeData = event?.data?.object ?? {};

  const eventLogData: any = {
    event_id: event.id,
    event_type: event.type,
    metadata: stripeData,
  };

  if ('customer' in stripeData) {
    eventLogData.customer_id = stripeData.customer;
  }

  if (event.type === 'checkout.session.completed') {
    const session = stripeData as Stripe.Checkout.Session;
    eventLogData.session_id = session.id;
    eventLogData.customer_email = session.customer_details?.email;
    eventLogData.payment_status = session.payment_status;
    eventLogData.mode = session.mode;

    console.log('Checkout Session Details:');
    console.log('- Session ID:', session.id);
    console.log('- Mode:', session.mode);
    console.log('- Payment Status:', session.payment_status);
    console.log('- Customer Email:', session.customer_details?.email);
    console.log('- Customer Name:', session.customer_details?.name);
    console.log('- Amount Total:', session.amount_total);
    console.log('- Metadata:', session.metadata);
  }

  const { error: logError } = await supabase
    .from('webhook_events')
    .insert(eventLogData);

  if (logError) {
    console.error('Failed to log webhook event:', logError);
  } else {
    console.log('Webhook event logged to database');
  }

  if (event.type !== 'checkout.session.completed') {
    console.log(`Ignoring event type: ${event.type}`);
    return;
  }

  const session = stripeData as Stripe.Checkout.Session;
  const { mode, payment_status, customer } = session;

  console.log('\n=== CHECKOUT SESSION ANALYSIS ===');
  console.log('Mode:', mode);
  console.log('Payment Status:', payment_status);
  console.log('Customer:', customer);

  if (mode === 'subscription') {
    console.log('Processing subscription checkout');
    if (customer && typeof customer === 'string') {
      await syncCustomerFromStripe(customer);
    }
    return;
  }

  if (mode === 'payment' && payment_status === 'paid') {
    console.log('\n=== PROCESSING ONE-TIME PAYMENT ===');

    try {
      const {
        id: checkout_session_id,
        payment_intent,
        amount_subtotal,
        amount_total,
        currency,
        customer_details,
        shipping_details,
        metadata,
      } = session;

      console.log('Payment Details:');
      console.log('- Session ID:', checkout_session_id);
      console.log('- Payment Intent:', payment_intent);
      console.log('- Amount Total:', amount_total);
      console.log('- Currency:', currency);

      const isAiOrder = metadata?.is_ai_order === 'true';
      const aiOrderReference = metadata?.ai_order_reference;

      console.log('- Is AI Order:', isAiOrder);
      console.log('- AI Order Reference:', aiOrderReference);

      const { error: orderError } = await supabase.from('stripe_orders').insert({
        checkout_session_id,
        payment_intent_id: payment_intent,
        customer_id: customer,
        amount_subtotal,
        amount_total,
        currency,
        payment_status,
        status: 'completed',
      });

      if (orderError) {
        console.error('Error inserting order:', orderError);

        await supabase
          .from('webhook_events')
          .update({
            email_sent: false,
            email_error: `Order insert failed: ${orderError.message}`
          })
          .eq('event_id', event.id);

        return;
      }

      console.log('Order record created in database');

      let checkoutData: CheckoutSessionData;

      if (isAiOrder && aiOrderReference) {
        console.log('\n=== PROCESSING AI ORDER PAYMENT ===');
        checkoutData = await handleAiOrderPayment(session, event.id, aiOrderReference);
      } else {
        checkoutData = await createAdminOrder(session, event.id);
      }

      if (checkoutData.orderReference && checkoutData.event_id) {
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
        await sendMetaCAPIEvent(stripeSessionInfo, checkoutData, checkoutData.orderReference);
      }

      console.log('\n=== SENDING INVOICE EMAIL ===');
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

      if (checkoutData.orderReference) {
        const emailResult = await sendInvoiceEmailForOrder(
          supabase,
          stripeSessionInfo,
          checkoutData.orderReference,
          event.id
        );
        console.log('Email send result:', emailResult);
      }

    } catch (error: any) {
      console.error('Error processing one-time payment:', error);
      console.error('Error stack:', error.stack);

      await supabase
        .from('webhook_events')
        .update({
          email_sent: false,
          email_error: error.message
        })
        .eq('event_id', event.id);
    }
  } else {
    console.log(`Skipping: mode=${mode}, payment_status=${payment_status}`);
  }
}

async function handleAiOrderPayment(session: Stripe.Checkout.Session, eventId: string, orderReference: string): Promise<CheckoutSessionData> {
  console.log('\n=== HANDLING AI ORDER PAYMENT ===');
  console.log('Order Reference:', orderReference);

  try {
    const { data: existingOrder, error: fetchError } = await supabase
      .from('admin_orders')
      .select('id, payment_status, cart_snapshot')
      .eq('order_reference', orderReference.toUpperCase())
      .maybeSingle();

    if (fetchError || !existingOrder) {
      console.error('AI order not found:', orderReference, fetchError);
      return { orderReference: null };
    }

    if (existingOrder.payment_status === 'paid') {
      console.log('Order already marked as paid, skipping update');
      return { orderReference };
    }

    const shippingAddress = session.shipping_details?.address ? {
      name: session.shipping_details.name || session.customer_details?.name || '',
      street: [session.shipping_details.address.line1, session.shipping_details.address.line2].filter(Boolean).join(', '),
      city: session.shipping_details.address.city || '',
      state: session.shipping_details.address.state || '',
      zip: session.shipping_details.address.postal_code || '',
      phone: session.customer_details?.phone || null,
    } : null;

    const updateData: Record<string, unknown> = {
      payment_status: 'paid',
      checkout_session_id: session.id,
      total_amount: (session.amount_total || 0) / 100,
      expires_at: null,
      updated_at: new Date().toISOString(),
    };

    if (session.customer_details?.name) {
      updateData.customer_name = session.customer_details.name;
    }
    if (session.customer_details?.email) {
      updateData.customer_email = session.customer_details.email;
    }
    if (session.customer_details?.phone) {
      updateData.customer_phone = session.customer_details.phone;
    }
    if (shippingAddress) {
      updateData.shipping_address = shippingAddress;
    }

    const { error: updateError } = await supabase
      .from('admin_orders')
      .update(updateData)
      .eq('id', existingOrder.id);

    if (updateError) {
      console.error('Failed to update AI order payment status:', updateError);
      return { orderReference: null };
    }

    console.log('AI order payment status updated to paid');

    const { error: historyError } = await supabase
      .from('order_status_history')
      .insert({
        order_id: existingOrder.id,
        previous_status: 'order_received',
        new_status: 'order_received',
        changed_by: 'system',
        notes: 'Payment confirmed via Stripe',
      });

    if (historyError) {
      console.error('Failed to create status history:', historyError);
    }

    const sessionDbId = session.metadata?.session_db_id;
    let cartData: any[] = [];

    if (sessionDbId) {
      const { data: checkoutSession } = await supabase
        .from('checkout_sessions')
        .select('cart_data')
        .eq('id', sessionDbId)
        .single();

      if (checkoutSession?.cart_data) {
        cartData = checkoutSession.cart_data;
      }
    }

    if (cartData.length === 0 && existingOrder.cart_snapshot) {
      const snapshot = existingOrder.cart_snapshot as any;
      cartData = snapshot.products?.map((p: any) => ({
        productName: p.productName,
        printType: snapshot.printType?.name || 'Blank',
        color: snapshot.color?.name || 'Unknown',
        sizeQuantities: Object.entries(p.sizeQuantities || {})
          .filter(([, qty]) => (qty as number) > 0)
          .map(([size, quantity]) => ({ size, quantity })),
        artworkFiles: snapshot.artwork || [],
      })) || [];
    }

    console.log('AI order payment processing complete');

    return {
      orderReference,
      event_id: session.metadata?.event_id,
      cart_data: cartData,
    };
  } catch (error: any) {
    console.error('Error handling AI order payment:', error);
    return { orderReference: null };
  }
}

async function createAdminOrder(session: Stripe.Checkout.Session, eventId: string): Promise<CheckoutSessionData> {
  console.log('\n=== CREATING ADMIN ORDER ===');

  const sessionDbId = session.metadata?.session_db_id;
  if (!sessionDbId) {
    console.error('No session_db_id found in metadata');
    return { orderReference: null };
  }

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

  return await finalizeOrderFromSession(supabase, sessionDbId, stripeSessionInfo);
}

async function syncCustomerFromStripe(customerId: string) {
  console.log('\n=== SYNCING SUBSCRIPTION ===');
  console.log('Customer ID:', customerId);

  try {
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      limit: 1,
      status: 'all',
      expand: ['data.default_payment_method'],
    });

    if (subscriptions.data.length === 0) {
      console.log('No subscriptions found for customer');

      const { error: noSubError } = await supabase.from('stripe_subscriptions').upsert(
        {
          customer_id: customerId,
          subscription_status: 'not_started',
        },
        {
          onConflict: 'customer_id',
        },
      );

      if (noSubError) {
        console.error('Error updating subscription status:', noSubError);
        throw new Error('Failed to update subscription status in database');
      }

      console.log('Subscription status updated to not_started');
      return;
    }

    const subscription = subscriptions.data[0];
    console.log('Subscription ID:', subscription.id);
    console.log('Subscription Status:', subscription.status);

    const { error: subError } = await supabase.from('stripe_subscriptions').upsert(
      {
        customer_id: customerId,
        subscription_id: subscription.id,
        price_id: subscription.items.data[0].price.id,
        current_period_start: subscription.current_period_start,
        current_period_end: subscription.current_period_end,
        cancel_at_period_end: subscription.cancel_at_period_end,
        ...(subscription.default_payment_method && typeof subscription.default_payment_method !== 'string'
          ? {
              payment_method_brand: subscription.default_payment_method.card?.brand ?? null,
              payment_method_last4: subscription.default_payment_method.card?.last4 ?? null,
            }
          : {}),
        status: subscription.status,
      },
      {
        onConflict: 'customer_id',
      },
    );

    if (subError) {
      console.error('Error syncing subscription:', subError);
      throw new Error('Failed to sync subscription in database');
    }

    console.log('Subscription synced successfully');
  } catch (error: any) {
    console.error('Failed to sync subscription:', error);
    throw error;
  }
}
