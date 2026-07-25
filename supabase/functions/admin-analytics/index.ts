import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface AnalyticsRequest {
  dateRange: 'today' | '7days' | '30days' | 'all';
}

interface CampaignStats {
  campaign: string;
  source: string;
  medium: string;
  visits: number;
  uniqueSessions: number;
  orders: number;
  revenue: number;
  conversionRate: number;
}

interface AnalyticsResponse {
  totalPageViews: number;
  uniqueSessions: number;
  totalOrders: number;
  totalRevenue: number;
  overallConversionRate: number;
  campaigns: CampaignStats[];
}

function getDateFilter(dateRange: string): Date {
  const now = new Date();
  switch (dateRange) {
    case 'today':
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case '7days':
      return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    case '30days':
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    default:
      return new Date(0);
  }
}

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

    const { dateRange = '30days' }: AnalyticsRequest = await req.json();
    const startDate = getDateFilter(dateRange);

    const { data: pageViews, error: pvError } = await supabase
      .from('page_views')
      .select('id, session_id, utm_source, utm_medium, utm_campaign, country')
      .gte('created_at', startDate.toISOString());

    if (pvError) {
      console.error('Error fetching page views:', pvError);
      throw new Error('Failed to fetch page views');
    }

    const { data: orders, error: ordersError } = await supabase
      .from('admin_orders')
      .select('id, utm_source, utm_medium, utm_campaign, total_amount, payment_status')
      .gte('order_date', startDate.toISOString())
      .in('payment_status', ['paid', null]);

    if (ordersError) {
      console.error('Error fetching orders:', ordersError);
      throw new Error('Failed to fetch orders');
    }

    const totalPageViews = pageViews?.length || 0;
    const uniqueSessions = new Set(pageViews?.map(pv => pv.session_id) || []).size;
    const totalOrders = orders?.length || 0;
    const totalRevenue = orders?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
    const overallConversionRate = uniqueSessions > 0 ? (totalOrders / uniqueSessions) * 100 : 0;

    const campaignMap = new Map<string, {
      source: string;
      medium: string;
      visits: number;
      sessions: Set<string>;
      orders: number;
      revenue: number;
    }>();

    pageViews?.forEach(pv => {
      // Direct traffic will fall back to 'direct' / 'none' via the || operators below

      const key = `${pv.utm_campaign || 'direct'}|${pv.utm_source || 'direct'}|${pv.utm_medium || 'none'}`;

      if (!campaignMap.has(key)) {
        campaignMap.set(key, {
          source: pv.utm_source || 'direct',
          medium: pv.utm_medium || 'none',
          visits: 0,
          sessions: new Set(),
          orders: 0,
          revenue: 0,
        });
      }

      const stats = campaignMap.get(key)!;
      stats.visits++;
      stats.sessions.add(pv.session_id);
    });

    orders?.forEach(order => {
      // Direct orders will fall back to 'direct' / 'none' via the || operators below

      const key = `${order.utm_campaign || 'direct'}|${order.utm_source || 'direct'}|${order.utm_medium || 'none'}`;

      if (!campaignMap.has(key)) {
        campaignMap.set(key, {
          source: order.utm_source || 'direct',
          medium: order.utm_medium || 'none',
          visits: 0,
          sessions: new Set(),
          orders: 0,
          revenue: 0,
        });
      }

      const stats = campaignMap.get(key)!;
      stats.orders++;
      stats.revenue += order.total_amount || 0;
    });

    const campaigns: CampaignStats[] = Array.from(campaignMap.entries())
      .map(([key, stats]) => {
        const [campaign] = key.split('|');
        const uniqueSessionCount = stats.sessions.size;
        return {
          campaign: campaign || 'direct',
          source: stats.source,
          medium: stats.medium,
          visits: stats.visits,
          uniqueSessions: uniqueSessionCount,
          orders: stats.orders,
          revenue: stats.revenue,
          conversionRate: uniqueSessionCount > 0 ? (stats.orders / uniqueSessionCount) * 100 : 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    const countryMap = new Map<string, number>();
    pageViews?.forEach(pv => {
      if (pv.country) {
        countryMap.set(pv.country, (countryMap.get(pv.country) || 0) + 1);
      }
    });

    const countries = Array.from(countryMap.entries())
      .map(([countryId, visits]) => ({ countryId, visits }))
      .sort((a, b) => b.visits - a.visits);

    const response: AnalyticsResponse = {
      totalPageViews,
      uniqueSessions,
      totalOrders,
      totalRevenue,
      overallConversionRate,
      campaigns,
      countries,
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Analytics error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
