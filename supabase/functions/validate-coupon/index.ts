import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ValidateCouponRequest {
  code: string;
}

interface ValidateCouponResponse {
  valid: boolean;
  discountType?: 'free' | 'percent';
  discountPercent?: number;
  message: string;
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
        JSON.stringify({ valid: false, message: 'Method not allowed' }),
        {
          status: 405,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { code }: ValidateCouponRequest = await req.json();

    if (!code || typeof code !== 'string') {
      const response: ValidateCouponResponse = {
        valid: false,
        message: 'Please enter a coupon code',
      };
      return new Response(JSON.stringify(response), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const normalizedCode = code.trim().toUpperCase();

    const { data: coupon, error } = await supabase
      .from('coupons')
      .select('id, code, discount_type, discount_percent, is_active, expires_at, usage_count, max_uses, applicable_products')
      .eq('code', normalizedCode)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      console.error('Database error:', error);
      throw new Error('Failed to validate coupon');
    }

    if (!coupon) {
      const response: ValidateCouponResponse = {
        valid: false,
        message: 'Invalid or expired coupon code',
      };
      return new Response(JSON.stringify(response), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
      await supabase
        .from('coupons')
        .update({ is_active: false })
        .eq('id', coupon.id);

      return new Response(JSON.stringify({
        valid: false,
        message: 'This coupon has expired',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (coupon.max_uses && coupon.usage_count >= coupon.max_uses) {
      return new Response(JSON.stringify({
        valid: false,
        message: 'This coupon has already been used',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const applicableProducts = coupon.applicable_products || null;

    if (coupon.discount_type === 'free') {
      return new Response(JSON.stringify({
        valid: true,
        discountType: 'free',
        applicableProducts,
        message: 'Coupon applied! Your order is complimentary.',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (coupon.discount_type === 'percent' && coupon.discount_percent) {
      const msg = coupon.discount_percent === 100
        ? 'Coupon applied! Your order is complimentary.'
        : `Coupon applied! ${coupon.discount_percent}% off your order.`;
      return new Response(JSON.stringify({
        valid: true,
        discountType: coupon.discount_percent === 100 ? 'free' : 'percent',
        discountPercent: coupon.discount_percent,
        applicableProducts,
        message: msg,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      valid: true,
      discountType: coupon.discount_type as 'free',
      applicableProducts,
      message: 'Coupon applied!',
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error validating coupon:', error);
    const response: ValidateCouponResponse = {
      valid: false,
      message: 'An error occurred. Please try again.',
    };
    return new Response(JSON.stringify(response), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});