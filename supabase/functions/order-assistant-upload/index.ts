import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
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

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ success: false, error: 'Method not allowed' }),
        { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File;
      const draftId = formData.get('draftId') as string;
      const token = formData.get('token') as string;
      const placement = formData.get('placement') as string;

      if (!file || !draftId || !token || !placement) {
        return new Response(
          JSON.stringify({ success: false, error: 'Missing required fields: file, draftId, token, placement' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: draft, error: draftError } = await supabase
        .from('order_assistant_drafts')
        .select('id, draft_data')
        .eq('id', draftId)
        .eq('token', token)
        .maybeSingle();

      if (draftError || !draft) {
        return new Response(
          JSON.stringify({ success: false, error: 'Invalid draft or token' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const timestamp = Date.now();
      const sanitizedFilename = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const storagePath = `assistant_${draftId}/${placement}_${timestamp}_${sanitizedFilename}`;

      const arrayBuffer = await file.arrayBuffer();
      const { error: uploadError } = await supabase.storage
        .from('artwork')
        .upload(storagePath, arrayBuffer, {
          contentType: file.type,
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw new Error(`Failed to upload file: ${uploadError.message}`);
      }

      const { data: urlData } = supabase.storage.from('artwork').getPublicUrl(storagePath);

      const draftData = draft.draft_data || {};
      const artwork = draftData.artwork || [];

      const existingIndex = artwork.findIndex((a: { placement: string }) => a.placement === placement);
      const artworkEntry = {
        filename: file.name,
        storagePath,
        placement,
        publicUrl: urlData.publicUrl,
        uploadedAt: new Date().toISOString(),
      };

      if (existingIndex >= 0) {
        artwork[existingIndex] = artworkEntry;
      } else {
        artwork.push(artworkEntry);
      }

      draftData.artwork = artwork;

      await supabase
        .from('order_assistant_drafts')
        .update({ draft_data: draftData, updated_at: new Date().toISOString() })
        .eq('id', draftId);

      return new Response(
        JSON.stringify({
          success: true,
          storagePath,
          publicUrl: urlData.publicUrl,
          filename: file.name,
          placement,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { draftId, token, placement } = await req.json();

    if (!draftId || !token || !placement) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing draftId, token, or placement' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: draft, error: draftError } = await supabase
      .from('order_assistant_drafts')
      .select('id')
      .eq('id', draftId)
      .eq('token', token)
      .maybeSingle();

    if (draftError || !draft) {
      return new Response(
        JSON.stringify({ success: false, error: 'Invalid draft or token' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const timestamp = Date.now();
    const storagePath = `assistant_${draftId}/${placement}_${timestamp}`;

    const { data: signedData, error: signedError } = await supabase.storage
      .from('artwork')
      .createSignedUploadUrl(storagePath);

    if (signedError || !signedData) {
      console.error('Signed URL error:', signedError);
      throw new Error('Failed to generate upload URL');
    }

    return new Response(
      JSON.stringify({
        success: true,
        signedUrl: signedData.signedUrl,
        storagePath,
        token: signedData.token,
        placement,
        expiresIn: 3600,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Order assistant upload error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
