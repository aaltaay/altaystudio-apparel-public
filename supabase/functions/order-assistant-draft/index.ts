import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function generateToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const url = new URL(req.url);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const action = pathParts[pathParts.length - 1];

    if (req.method === 'POST' && action === 'create') {
      const token = generateToken();

      const initialDraftData = {
        products: [],
        color: null,
        printType: null,
        sizeQuantities: {},
        artwork: [],
        specialInstructions: '',
        deliveryMethod: 'pickup',
        shippingAddress: null,
        customerEmail: null,
        customerName: null,
        customerPhone: null,
      };

      const { data: draft, error } = await supabase
        .from('order_assistant_drafts')
        .insert({
          token,
          draft_data: initialDraftData,
          conversation_history: [],
          status: 'collecting_info',
        })
        .select('id, token')
        .single();

      if (error) {
        console.error('Failed to create draft:', error);
        throw new Error('Failed to create draft session');
      }

      return new Response(
        JSON.stringify({
          success: true,
          draftId: draft.id,
          token: draft.token,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (req.method === 'GET') {
      const draftId = url.searchParams.get('draftId');
      const token = url.searchParams.get('token');

      if (!draftId || !token) {
        return new Response(
          JSON.stringify({ success: false, error: 'Missing draftId or token' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const { data: draft, error } = await supabase
        .from('order_assistant_drafts')
        .select('*')
        .eq('id', draftId)
        .eq('token', token)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      if (error || !draft) {
        return new Response(
          JSON.stringify({ success: false, error: 'Draft not found or expired' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          draft: {
            id: draft.id,
            draftData: draft.draft_data,
            conversationHistory: draft.conversation_history,
            status: draft.status,
            createdAt: draft.created_at,
            updatedAt: draft.updated_at,
          },
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (req.method === 'PUT') {
      const { draftId, token, draftData, status } = await req.json();

      if (!draftId || !token) {
        return new Response(
          JSON.stringify({ success: false, error: 'Missing draftId or token' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (draftData) {
        updateData.draft_data = draftData;
      }

      if (status) {
        updateData.status = status;
      }

      const { data: draft, error } = await supabase
        .from('order_assistant_drafts')
        .update(updateData)
        .eq('id', draftId)
        .eq('token', token)
        .select('id, draft_data, status')
        .single();

      if (error) {
        console.error('Failed to update draft:', error);
        return new Response(
          JSON.stringify({ success: false, error: 'Failed to update draft' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          draft: {
            id: draft.id,
            draftData: draft.draft_data,
            status: draft.status,
          },
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: unknown) {
    console.error('Order assistant draft error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
