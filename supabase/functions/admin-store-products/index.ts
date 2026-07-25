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
    const productId = url.searchParams.get('id');

    if (req.method === 'GET') {
      const storeId = url.searchParams.get('store_id');

      let query = supabase
        .from('store_products')
        .select('*, store:stores(id, name, slug)')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      if (storeId) {
        query = query.eq('store_id', storeId);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to fetch products: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ products: data || [] }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'POST') {
      const body = await req.json();

      const { data: existing } = await supabase
        .from('store_products')
        .select('id')
        .eq('slug', body.slug)
        .maybeSingle();

      if (existing) {
        return new Response(
          JSON.stringify({ error: 'A product with this slug already exists' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data, error } = await supabase
        .from('store_products')
        .insert({
          title: body.title,
          slug: body.slug,
          description: body.description || null,
          description_text: body.description_text || null,
          material_info: body.material_info || null,
          base_price: body.base_price,
          images: body.images || [],
          available_sizes: body.available_sizes || [],
          is_active: body.is_active ?? true,
          sort_order: body.sort_order ?? 0,
          store_id: body.store_id || null,
          category: body.category || null,
        })
        .select('*, store:stores(id, name, slug)')
        .single();

      if (error) {
        throw new Error(`Failed to create product: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ product: data }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'PUT') {
      if (!productId) {
        return new Response(
          JSON.stringify({ error: 'Product ID is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const body = await req.json();

      if (body.slug) {
        const { data: existing } = await supabase
          .from('store_products')
          .select('id')
          .eq('slug', body.slug)
          .neq('id', productId)
          .maybeSingle();

        if (existing) {
          return new Response(
            JSON.stringify({ error: 'A product with this slug already exists' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (body.title !== undefined) updateData.title = body.title;
      if (body.slug !== undefined) updateData.slug = body.slug;
      if (body.description !== undefined) updateData.description = body.description;
      if (body.description_text !== undefined) updateData.description_text = body.description_text;
      if (body.material_info !== undefined) updateData.material_info = body.material_info;
      if (body.base_price !== undefined) updateData.base_price = body.base_price;
      if (body.images !== undefined) updateData.images = body.images;
      if (body.available_sizes !== undefined) updateData.available_sizes = body.available_sizes;
      if (body.is_active !== undefined) updateData.is_active = body.is_active;
      if (body.sort_order !== undefined) updateData.sort_order = body.sort_order;
      if (body.store_id !== undefined) updateData.store_id = body.store_id || null;
      if (body.category !== undefined) updateData.category = body.category || null;

      const { data, error } = await supabase
        .from('store_products')
        .update(updateData)
        .eq('id', productId)
        .select('*, store:stores(id, name, slug)')
        .single();

      if (error) {
        throw new Error(`Failed to update product: ${error.message}`);
      }

      return new Response(
        JSON.stringify({ product: data }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'DELETE') {
      if (!productId) {
        return new Response(
          JSON.stringify({ error: 'Product ID is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { error } = await supabase
        .from('store_products')
        .delete()
        .eq('id', productId);

      if (error) {
        throw new Error(`Failed to delete product: ${error.message}`);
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
  } catch (error: any) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
