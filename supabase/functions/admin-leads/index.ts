import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }



    const authError = await requireAdminAuth(req);
    if (authError) return authError;
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const filter = url.searchParams.get('filter') || 'all';
      const search = url.searchParams.get('search') || '';
      const sortBy = url.searchParams.get('sortBy') || 'created_at';
      const sortDirection = url.searchParams.get('sortDirection') || 'desc';
      const sourceFilter = url.searchParams.get('source') || 'all';

      let query = supabase
        .from('leads')
        .select('*')
        .order(sortBy === 'created_at' ? 'created_at' : 'created_at', { ascending: sortDirection === 'asc' });

      if (sourceFilter !== 'all') {
        query = query.eq('source', sourceFilter);
      }

      const { data: leads, error: leadsError } = await query;

      if (leadsError) throw leadsError;

      const couponCodes = (leads || [])
        .map((l: any) => l.coupon_code)
        .filter(Boolean);

      const couponsMap: Record<string, any> = {};
      if (couponCodes.length > 0) {
        const { data: coupons } = await supabase
          .from('coupons')
          .select('code, is_active, usage_count, max_uses, expires_at, discount_percent, discount_type, applicable_products, created_at')
          .in('code', couponCodes);

        if (coupons) {
          for (const c of coupons) {
            couponsMap[c.code] = c;
          }
        }
      }

      let enrichedLeads = (leads || []).map((lead: any) => {
        const coupon = lead.coupon_code ? couponsMap[lead.coupon_code] || null : null;
        const isExpired = coupon?.expires_at && new Date(coupon.expires_at) < new Date();
        const isUsed = coupon?.max_uses && coupon?.usage_count >= coupon.max_uses;

        let couponStatus = 'no_coupon';
        if (coupon) {
          if (isUsed) couponStatus = 'used';
          else if (isExpired) couponStatus = 'expired';
          else if (coupon.is_active) couponStatus = 'active';
          else couponStatus = 'inactive';
        }

        return {
          ...lead,
          coupon: coupon ? {
            code: coupon.code,
            is_active: coupon.is_active,
            usage_count: coupon.usage_count,
            max_uses: coupon.max_uses,
            expires_at: coupon.expires_at,
            discount_percent: coupon.discount_percent,
            discount_type: coupon.discount_type,
            applicable_products: coupon.applicable_products,
            created_at: coupon.created_at,
          } : null,
          coupon_status: couponStatus,
        };
      });

      if (search) {
        const lowerSearch = search.toLowerCase();
        enrichedLeads = enrichedLeads.filter((lead: any) =>
          lead.email?.toLowerCase().includes(lowerSearch) ||
          lead.phone?.includes(lowerSearch) ||
          lead.coupon_code?.toLowerCase().includes(lowerSearch)
        );
      }

      if (filter !== 'all') {
        enrichedLeads = enrichedLeads.filter((lead: any) => {
          switch (filter) {
            case 'active': return lead.coupon_status === 'active';
            case 'used': return lead.coupon_status === 'used';
            case 'expired': return lead.coupon_status === 'expired';
            default: return true;
          }
        });
      }

      if (sortBy === 'email') {
        enrichedLeads.sort((a: any, b: any) => {
          const cmp = (a.email || '').localeCompare(b.email || '');
          return sortDirection === 'asc' ? cmp : -cmp;
        });
      } else if (sortBy === 'coupon_status') {
        const statusOrder: Record<string, number> = { active: 0, used: 1, expired: 2, inactive: 3, no_coupon: 4 };
        enrichedLeads.sort((a: any, b: any) => {
          const cmp = (statusOrder[a.coupon_status] || 99) - (statusOrder[b.coupon_status] || 99);
          return sortDirection === 'asc' ? cmp : -cmp;
        });
      }

      const { data: allLeads } = await supabase.from('leads').select('source');
      const sources = [...new Set((allLeads || []).map((l: any) => l.source).filter(Boolean))];

      const stats = {
        total: enrichedLeads.length,
        active: enrichedLeads.filter((l: any) => l.coupon_status === 'active').length,
        used: enrichedLeads.filter((l: any) => l.coupon_status === 'used').length,
        expired: enrichedLeads.filter((l: any) => l.coupon_status === 'expired').length,
        sources,
      };

      return new Response(
        JSON.stringify({ leads: enrichedLeads, stats }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Admin leads error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
