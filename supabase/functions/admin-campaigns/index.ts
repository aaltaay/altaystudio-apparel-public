import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface CampaignSettings {
  id: string;
  campaign_type: string;
  name: string;
  is_enabled: boolean;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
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
    const url = new URL(req.url);
    const campaignType = url.searchParams.get('type');

    if (req.method === 'GET') {
      if (campaignType) {
        const { data, error } = await supabase
          .from('campaign_settings')
          .select('*')
          .eq('campaign_type', campaignType)
          .maybeSingle();

        if (error) throw error;

        return new Response(JSON.stringify({ success: true, campaign: data }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data, error } = await supabase
        .from('campaign_settings')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      return new Response(JSON.stringify({ success: true, campaigns: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const body = await req.json();
      const { campaign_type, name, is_enabled, settings } = body;

      if (!campaign_type) {
        return new Response(
          JSON.stringify({ success: false, error: 'campaign_type is required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (name !== undefined) updateData.name = name;
      if (is_enabled !== undefined) updateData.is_enabled = is_enabled;
      if (settings !== undefined) updateData.settings = settings;

      const { data, error } = await supabase
        .from('campaign_settings')
        .update(updateData)
        .eq('campaign_type', campaign_type)
        .select()
        .single();

      if (error) throw error;

      return new Response(JSON.stringify({ success: true, campaign: data }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: unknown) {
    console.error('Error in admin-campaigns:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});