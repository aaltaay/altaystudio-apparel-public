import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

function isValidPhone(phone: string): boolean {
  const digits = normalizePhone(phone);
  return digits.length >= 10;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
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

    const body = await req.json();
    const { name, email, phone, source, utm_source, utm_medium, utm_campaign } = body;

    if (!email && !phone) {
      return new Response(
        JSON.stringify({ error: 'Please provide either an email or phone number' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (email && !isValidEmail(email)) {
      return new Response(
        JSON.stringify({ error: 'Please enter a valid email address' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (phone && !isValidPhone(phone)) {
      return new Response(
        JSON.stringify({ error: 'Please enter a valid phone number (at least 10 digits)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const normalizedPhone = phone ? normalizePhone(phone) : null;
    const normalizedEmail = email ? email.toLowerCase().trim() : null;

    let existingLead = null;

    if (normalizedEmail) {
      const { data } = await supabase
        .from('leads')
        .select('id, name')
        .eq('email', normalizedEmail)
        .maybeSingle();
      existingLead = data;
    }

    if (!existingLead && normalizedPhone) {
      const { data } = await supabase
        .from('leads')
        .select('id, name')
        .eq('phone', normalizedPhone)
        .maybeSingle();
      existingLead = data;
    }

    const trimmedName = name ? name.trim() : null;

    if (existingLead) {
      const updateData: Record<string, any> = {};
      if (trimmedName && !existingLead.name) updateData.name = trimmedName;
      if (normalizedEmail && !existingLead.email) updateData.email = normalizedEmail;
      if (normalizedPhone && !existingLead.phone) updateData.phone = normalizedPhone;

      if (Object.keys(updateData).length > 0) {
        await supabase
          .from('leads')
          .update(updateData)
          .eq('id', existingLead.id);
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Thank you! We will be in touch soon.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { error: insertError } = await supabase
      .from('leads')
      .insert({
        name: trimmedName,
        email: normalizedEmail,
        phone: normalizedPhone,
        source: source || 'campaign',
        status: 'new',
        utm_source: utm_source || null,
        utm_medium: utm_medium || null,
        utm_campaign: utm_campaign || null,
      });

    if (insertError) {
      console.error('Insert error:', insertError);
      throw new Error('Failed to save your information');
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Thank you! We will be in touch soon.' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Submit campaign lead error:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Something went wrong. Please try again.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
