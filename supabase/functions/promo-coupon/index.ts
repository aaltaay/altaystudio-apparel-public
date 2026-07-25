import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface PromoCouponRequest {
  email: string;
  source?: string;
}

interface PromoCouponResponse {
  success: boolean;
  couponCode?: string;
  discountPercent?: number;
  expiresAt?: string;
  isExisting?: boolean;
  message: string;
}

interface CampaignSettings {
  discount: {
    percentage: number;
    expirationDays: number;
  };
}

function generateCouponCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'PROMO';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

async function getCampaignSettings(supabase: ReturnType<typeof createClient>): Promise<{ discountPercent: number; expirationDays: number }> {
  const defaultSettings = { discountPercent: 20, expirationDays: 7 };

  try {
    const { data, error } = await supabase
      .from('campaign_settings')
      .select('settings')
      .eq('campaign_type', 'email_popup')
      .eq('is_enabled', true)
      .maybeSingle();

    if (error || !data) {
      return defaultSettings;
    }

    const settings = data.settings as CampaignSettings;
    return {
      discountPercent: settings?.discount?.percentage ?? defaultSettings.discountPercent,
      expirationDays: settings?.discount?.expirationDays ?? defaultSettings.expirationDays,
    };
  } catch {
    return defaultSettings;
  }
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

    const { email, source = 'popup' }: PromoCouponRequest = await req.json();

    if (!email || typeof email !== 'string') {
      const response: PromoCouponResponse = {
        success: false,
        message: 'Please enter a valid email address',
      };
      return new Response(JSON.stringify(response), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      const response: PromoCouponResponse = {
        success: false,
        message: 'Please enter a valid email address',
      };
      return new Response(JSON.stringify(response), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: existingCoupon, error: lookupError } = await supabase
      .from('coupons')
      .select('id, code, discount_percent, expires_at, is_active')
      .eq('email', normalizedEmail)
      .eq('is_promo', true)
      .maybeSingle();

    if (lookupError) {
      console.error('Database lookup error:', lookupError);
      throw new Error('Failed to check for existing coupon');
    }

    if (existingCoupon) {
      const isExpired = existingCoupon.expires_at && new Date(existingCoupon.expires_at) < new Date();

      if (!isExpired && existingCoupon.is_active) {
        const response: PromoCouponResponse = {
          success: true,
          couponCode: existingCoupon.code,
          discountPercent: existingCoupon.discount_percent,
          expiresAt: existingCoupon.expires_at,
          isExisting: true,
          message: 'Your coupon has already been applied to checkout.',
        };
        return new Response(JSON.stringify(response), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (isExpired) {
        await supabase
          .from('coupons')
          .update({ is_active: false })
          .eq('id', existingCoupon.id);
      }
    }

    const campaignSettings = await getCampaignSettings(supabase);
    const { discountPercent, expirationDays } = campaignSettings;

    const couponCode = generateCouponCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expirationDays);

    const { error: insertError } = await supabase
      .from('coupons')
      .insert({
        code: couponCode,
        email: normalizedEmail,
        discount_type: 'percent',
        discount_percent: discountPercent,
        is_active: true,
        is_promo: true,
        promo_source: source,
        expires_at: expiresAt.toISOString(),
        description: `${discountPercent}% promo coupon for ${normalizedEmail}`,
      });

    if (insertError) {
      console.error('Database insert error:', insertError);
      if (insertError.code === '23505') {
        const newCode = generateCouponCode();
        const { error: retryError } = await supabase
          .from('coupons')
          .insert({
            code: newCode,
            email: normalizedEmail,
            discount_type: 'percent',
            discount_percent: discountPercent,
            is_active: true,
            is_promo: true,
            promo_source: source,
            expires_at: expiresAt.toISOString(),
            description: `${discountPercent}% promo coupon for ${normalizedEmail}`,
          });

        if (retryError) {
          throw new Error('Failed to create coupon');
        }

        const response: PromoCouponResponse = {
          success: true,
          couponCode: newCode,
          discountPercent,
          expiresAt: expiresAt.toISOString(),
          isExisting: false,
          message: `Your ${discountPercent}% discount has been applied to checkout!`,
        };
        return new Response(JSON.stringify(response), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error('Failed to create coupon');
    }

    const response: PromoCouponResponse = {
      success: true,
      couponCode: couponCode,
      discountPercent,
      expiresAt: expiresAt.toISOString(),
      isExisting: false,
      message: `Your ${discountPercent}% discount has been applied to checkout!`,
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Error processing promo coupon:', error);
    const response: PromoCouponResponse = {
      success: false,
      message: 'An error occurred. Please try again.',
    };
    return new Response(JSON.stringify(response), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});