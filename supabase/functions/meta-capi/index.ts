import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const PIXEL_ID = Deno.env.get('META_PIXEL_ID') || '000000000000000';
const ACCESS_TOKEN = Deno.env.get('META_PIXEL_ACCESS_TOKEN');

interface PurchaseData {
  eventId: string;
  orderId: string;
  value: number;
  currency: string;
  email: string;
  contents: Array<{ id: string; quantity: number; item_price: number }>;
  couponCode?: string;
}

function hashSha256(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(value.toLowerCase().trim());
  return crypto.subtle.digest('SHA-256', data).then((hashBuffer) => {
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!ACCESS_TOKEN) {
      return new Response(
        JSON.stringify({ error: 'META_PIXEL_ACCESS_TOKEN not configured' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data: PurchaseData = await req.json();
    const { eventId, orderId, value, currency, email, contents, couponCode } = data;

    if (!eventId || !orderId || !value || !email) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: eventId, orderId, value, email' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const hashedEmail = await hashSha256(email);
    const eventTime = Math.floor(Date.now() / 1000);

    const customData: Record<string, unknown> = {
      value,
      currency: currency || 'USD',
      order_id: orderId,
      contents: contents || [],
      content_type: 'product',
      num_items: contents?.reduce((sum, c) => sum + c.quantity, 0) || 1,
    };

    if (couponCode) {
      customData.coupon = couponCode;
    }

    const eventPayload = {
      data: [
        {
          event_name: 'Purchase',
          event_time: eventTime,
          event_id: eventId,
          action_source: 'website',
          user_data: {
            em: [hashedEmail],
          },
          custom_data: customData,
        },
      ],
    };

    console.log('[Meta CAPI] Sending Purchase event:', {
      eventId,
      orderId,
      value,
      currency,
      couponCode: couponCode || 'none',
    });

    const response = await fetch(
      `https://graph.facebook.com/v18.0/${PIXEL_ID}/events?access_token=${ACCESS_TOKEN}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventPayload),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error('[Meta CAPI] Error response:', result);
      return new Response(JSON.stringify({ success: false, error: result }), {
        status: response.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    console.log('[Meta CAPI] Success:', result);
    return new Response(JSON.stringify({ success: true, result }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Meta CAPI] Exception:', message);
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
