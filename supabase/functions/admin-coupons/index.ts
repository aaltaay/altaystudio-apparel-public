import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Secret",
};

interface Coupon {
  id: string;
  code: string;
  discount_type: string;
  discount_percent: number | null;
  is_active: boolean;
  is_promo: boolean;
  usage_count: number;
  description: string | null;
  email: string | null;
  expires_at: string | null;
  promo_source: string | null;
  created_at: string;
  updated_at: string;
}

interface CreateCouponInput {
  code: string;
  discount_type: 'free' | 'percent';
  discount_percent?: number;
  description?: string;
  expires_at?: string;
  is_promo?: boolean;
  promo_source?: string;
}

interface UpdateCouponInput {
  is_active?: boolean;
  discount_type?: 'free' | 'percent';
  discount_percent?: number;
  description?: string;
  expires_at?: string | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }



    const authError = await requireAdminAuth(req);
    if (authError) return authError;
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const url = new URL(req.url);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const couponId = pathParts.length > 1 ? pathParts[pathParts.length - 1] : null;

    if (req.method === "GET") {
      const filter = url.searchParams.get('filter') || 'all';
      const search = url.searchParams.get('search') || '';
      const sortBy = url.searchParams.get('sortBy') || 'created_at';
      const sortDirection = url.searchParams.get('sortDirection') || 'desc';

      let query = supabase
        .from('coupons')
        .select('*');

      if (filter === 'active') {
        query = query.eq('is_active', true);
      } else if (filter === 'inactive') {
        query = query.eq('is_active', false);
      } else if (filter === 'expired') {
        query = query.not('expires_at', 'is', null).lt('expires_at', new Date().toISOString());
      } else if (filter === 'promo') {
        query = query.eq('is_promo', true);
      } else if (filter === 'manual') {
        query = query.eq('is_promo', false);
      }

      if (search) {
        query = query.or(`code.ilike.%${search}%,description.ilike.%${search}%,email.ilike.%${search}%`);
      }

      const validSortColumns = ['created_at', 'code', 'usage_count', 'expires_at', 'discount_percent'];
      const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
      query = query.order(sortColumn, { ascending: sortDirection === 'asc', nullsFirst: false });

      const { data: coupons, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch coupons: ${error.message}`);
      }

      const stats = {
        total: coupons?.length || 0,
        active: coupons?.filter(c => c.is_active).length || 0,
        expired: coupons?.filter(c => c.expires_at && new Date(c.expires_at) < new Date()).length || 0,
        promo: coupons?.filter(c => c.is_promo).length || 0,
        manual: coupons?.filter(c => !c.is_promo).length || 0,
        totalUsage: coupons?.reduce((sum, c) => sum + (c.usage_count || 0), 0) || 0,
      };

      return new Response(
        JSON.stringify({ coupons, stats }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "POST") {
      const input: CreateCouponInput = await req.json();

      if (!input.code) {
        return new Response(
          JSON.stringify({ error: 'Coupon code is required' }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const code = input.code.toUpperCase().trim();

      const { data: existing } = await supabase
        .from('coupons')
        .select('id')
        .eq('code', code)
        .maybeSingle();

      if (existing) {
        return new Response(
          JSON.stringify({ error: 'A coupon with this code already exists' }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: coupon, error } = await supabase
        .from('coupons')
        .insert({
          code,
          discount_type: input.discount_type || 'percent',
          discount_percent: input.discount_type === 'percent' ? (input.discount_percent || 10) : null,
          description: input.description || null,
          expires_at: input.expires_at || null,
          is_promo: input.is_promo || false,
          promo_source: input.promo_source || null,
          is_active: true,
          usage_count: 0,
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to create coupon: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ coupon }),
        {
          status: 201,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "PUT" || req.method === "PATCH") {
      if (!couponId) {
        return new Response(
          JSON.stringify({ error: 'Coupon ID is required' }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const input: UpdateCouponInput = await req.json();

      const updateData: Record<string, unknown> = {};
      if (typeof input.is_active === 'boolean') updateData.is_active = input.is_active;
      if (input.discount_type) updateData.discount_type = input.discount_type;
      if (typeof input.discount_percent === 'number') updateData.discount_percent = input.discount_percent;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.expires_at !== undefined) updateData.expires_at = input.expires_at;

      const { data: coupon, error } = await supabase
        .from('coupons')
        .update(updateData)
        .eq('id', couponId)
        .select()
        .single();

      if (error) {
        throw new Error(`Failed to update coupon: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ coupon }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    if (req.method === "DELETE") {
      if (!couponId) {
        return new Response(
          JSON.stringify({ error: 'Coupon ID is required' }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { error } = await supabase
        .from('coupons')
        .delete()
        .eq('id', couponId);

      if (error) {
        throw new Error(`Failed to delete coupon: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ success: true }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error('Admin coupons error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});