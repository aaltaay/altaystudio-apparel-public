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
    const url = new URL(req.url);
    const storeId = url.searchParams.get('id');

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('stores')
        .select(`
          *,
          products:store_products(count)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Failed to fetch stores: ${error.message}`);
      }

      const storesWithCount = (data || []).map((store: Record<string, unknown>) => ({
        ...store,
        product_count: Array.isArray(store.products) && store.products.length > 0
          ? (store.products[0] as { count: number }).count
          : 0,
        products: undefined,
      }));

      return new Response(
        JSON.stringify({ stores: storesWithCount }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'POST') {
      const body = await req.json();

      if (!body.name || !body.slug) {
        return new Response(
          JSON.stringify({ error: 'Name and slug are required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: existing } = await supabase
        .from('stores')
        .select('id')
        .eq('slug', body.slug)
        .maybeSingle();

      if (existing) {
        return new Response(
          JSON.stringify({ error: 'A store with this slug already exists' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data, error } = await supabase
        .from('stores')
        .insert({
          name: body.name,
          slug: body.slug.toLowerCase(),
          description: body.description || null,
          logo_url: body.logo_url || null,
          primary_color: body.primary_color || '#2563eb',
          is_active: body.is_active ?? true,
        })
        .select()
        .single();

      if (error) {
        if (error.message.includes('reserved')) {
          return new Response(
            JSON.stringify({ error: error.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        throw new Error(`Failed to create store: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ store: data }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'PUT') {
      if (!storeId) {
        return new Response(
          JSON.stringify({ error: 'Store ID is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const body = await req.json();

      if (body.slug) {
        const { data: existing } = await supabase
          .from('stores')
          .select('id')
          .eq('slug', body.slug)
          .neq('id', storeId)
          .maybeSingle();

        if (existing) {
          return new Response(
            JSON.stringify({ error: 'A store with this slug already exists' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (body.name !== undefined) updateData.name = body.name;
      if (body.slug !== undefined) updateData.slug = body.slug.toLowerCase();
      if (body.description !== undefined) updateData.description = body.description;
      if (body.logo_url !== undefined) updateData.logo_url = body.logo_url;
      if (body.primary_color !== undefined) updateData.primary_color = body.primary_color;
      if (body.is_active !== undefined) updateData.is_active = body.is_active;

      const { data, error } = await supabase
        .from('stores')
        .update(updateData)
        .eq('id', storeId)
        .select()
        .single();

      if (error) {
        if (error.message.includes('reserved')) {
          return new Response(
            JSON.stringify({ error: error.message }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        throw new Error(`Failed to update store: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ store: data }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'DELETE') {
      if (!storeId) {
        return new Response(
          JSON.stringify({ error: 'Store ID is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: products } = await supabase
        .from('store_products')
        .select('id')
        .eq('store_id', storeId)
        .limit(1);

      if (products && products.length > 0) {
        return new Response(
          JSON.stringify({ error: 'Cannot delete store with existing products. Remove or reassign products first.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { error } = await supabase
        .from('stores')
        .delete()
        .eq('id', storeId);

      if (error) {
        throw new Error(`Failed to delete store: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error:', message);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
