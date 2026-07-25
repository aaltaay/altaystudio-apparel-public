import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ScarcityRequest {
  sessionId: string;
  action: 'status' | 'decrement';
}

const INITIAL_STOCK = 250;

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
        JSON.stringify({ error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body: ScarcityRequest = await req.json();
    const { sessionId, action } = body;

    if (!sessionId || typeof sessionId !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Invalid sessionId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if session exists
    const { data: sessionData, error: sessionError } = await supabase
      .from('scarcity_sessions')
      .select('shirts_remaining, sold_out_at')
      .eq('session_id', sessionId)
      .maybeSingle();

    if (sessionError) {
      throw sessionError;
    }

    let shirtsRemaining = INITIAL_STOCK;
    let isNewSession = false;

    if (!sessionData) {
      // Create new session
      const { error: insertError } = await supabase
        .from('scarcity_sessions')
        .insert({
          session_id: sessionId,
          shirts_remaining: INITIAL_STOCK,
        });
      
      if (insertError) throw insertError;
      isNewSession = true;
    } else {
      shirtsRemaining = sessionData.shirts_remaining;

      // Check 48-hour evergreen reset
      if (sessionData.sold_out_at) {
        const soldOutDate = new Date(sessionData.sold_out_at);
        const now = new Date();
        const diffHours = Math.abs(now.getTime() - soldOutDate.getTime()) / 36e5;
        
        if (diffHours >= 48) {
          // Reset funnel
          shirtsRemaining = INITIAL_STOCK;
          await supabase
            .from('scarcity_sessions')
            .update({
              shirts_remaining: INITIAL_STOCK,
              sold_out_at: null,
              updated_at: new Date().toISOString()
            })
            .eq('session_id', sessionId);
        }
      }
    }

    if (action === 'decrement' && shirtsRemaining > 0) {
      shirtsRemaining -= 1;
      const updateData: any = {
        shirts_remaining: shirtsRemaining,
        updated_at: new Date().toISOString()
      };

      if (shirtsRemaining === 0) {
        updateData.sold_out_at = new Date().toISOString();
      }

      const { error: updateError } = await supabase
        .from('scarcity_sessions')
        .update(updateData)
        .eq('session_id', sessionId);
      
      if (updateError) throw updateError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        shirtsRemaining,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error processing scarcity request:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message || 'An error occurred' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
