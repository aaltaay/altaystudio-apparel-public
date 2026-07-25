import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface LeadRequest {
  email: string;
  source?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
}

function generateCouponCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'FREE';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, message: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: LeadRequest = await req.json();
    const { email, source = 'landing_page', utm_source, utm_medium, utm_campaign, utm_term, utm_content } = body;

    if (!email || typeof email !== 'string') {
      return new Response(
        JSON.stringify({ success: false, message: 'Please enter a valid email address' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return new Response(
        JSON.stringify({ success: false, message: 'Please enter a valid email address' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: existingLead } = await supabase
      .from('leads')
      .select('id, coupon_code')
      .eq('email', normalizedEmail)
      .maybeSingle();

    if (existingLead?.coupon_code) {
      const { data: existingCoupon } = await supabase
        .from('coupons')
        .select('code, is_active, expires_at, usage_count, max_uses, applicable_products')
        .eq('code', existingLead.coupon_code)
        .maybeSingle();

      if (existingCoupon) {
        const isExpired = existingCoupon.expires_at && new Date(existingCoupon.expires_at) < new Date();
        const isUsed = existingCoupon.max_uses && existingCoupon.usage_count >= existingCoupon.max_uses;

        if (isUsed) {
          return new Response(
            JSON.stringify({
              success: false,
              isExisting: true,
              alreadyUsed: true,
              message: 'This email has already claimed and used a free shirt coupon.',
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (!isExpired && existingCoupon.is_active) {
          return new Response(
            JSON.stringify({
              success: true,
              couponCode: existingCoupon.code,
              isExisting: true,
              applicableProducts: existingCoupon.applicable_products || null,
              message: 'Your free t-shirt offer is still active!',
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    const couponCode = generateCouponCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const shirtProducts = ['short_sleeve', 'long_sleeve', 'womens_vneck'];

    const { error: couponError } = await supabase
      .from('coupons')
      .insert({
        code: couponCode,
        email: normalizedEmail,
        discount_type: 'percent',
        discount_percent: 100,
        is_active: true,
        is_promo: true,
        promo_source: source,
        expires_at: expiresAt.toISOString(),
        description: `Free t-shirt coupon for ${normalizedEmail}`,
        applicable_products: shirtProducts,
        max_uses: 1,
      });

    if (couponError) {
      if (couponError.code === '23505') {
        const retryCode = generateCouponCode();
        const { error: retryError } = await supabase
          .from('coupons')
          .insert({
            code: retryCode,
            email: normalizedEmail,
            discount_type: 'percent',
            discount_percent: 100,
            is_active: true,
            is_promo: true,
            promo_source: source,
            expires_at: expiresAt.toISOString(),
            description: `Free t-shirt coupon for ${normalizedEmail}`,
            applicable_products: shirtProducts,
            max_uses: 1,
          });

        if (retryError) {
          throw new Error('Failed to create coupon');
        }

        await upsertLead(supabase, normalizedEmail, source, retryCode, utm_source, utm_medium, utm_campaign, utm_term, utm_content);

        return new Response(
          JSON.stringify({
            success: true,
            couponCode: retryCode,
            isExisting: false,
            applicableProducts: shirtProducts,
            message: 'Your free t-shirt coupon is ready!',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error('Failed to create coupon');
    }

    await upsertLead(supabase, normalizedEmail, source, couponCode, utm_source, utm_medium, utm_campaign, utm_term, utm_content);

    return new Response(
      JSON.stringify({
        success: true,
        couponCode,
        isExisting: false,
        applicableProducts: shirtProducts,
        message: 'Your free t-shirt coupon is ready!',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error processing lead submission:', error);
    return new Response(
      JSON.stringify({ success: false, message: 'An error occurred. Please try again.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function upsertLead(
  supabase: ReturnType<typeof createClient>,
  email: string,
  source: string,
  couponCode: string,
  utm_source?: string,
  utm_medium?: string,
  utm_campaign?: string,
  utm_term?: string,
  utm_content?: string,
) {
  const { error } = await supabase
    .from('leads')
    .upsert(
      {
        email,
        source,
        coupon_code: couponCode,
        utm_source: utm_source || null,
        utm_medium: utm_medium || null,
        utm_campaign: utm_campaign || null,
        utm_term: utm_term || null,
        utm_content: utm_content || null,
      },
      { onConflict: 'email' }
    );

  if (error) {
    console.error('Error upserting lead:', error);
  }
}
