import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { requireDevEndpointAuth } from "../_shared/admin-auth.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  console.log('=== TEST EMAIL FUNCTION CALLED ===');
  console.log('Request method:', req.method);

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }



    const authError = await requireDevEndpointAuth(req);
    if (authError) return authError;
  try {
    console.log('Checking for Resend API key...');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    if (!resendApiKey) {
      console.error('RESEND_API_KEY environment variable not found');
      return new Response(
        JSON.stringify({ 
          error: 'Resend API key not configured',
          details: 'RESEND_API_KEY environment variable is missing. Please configure it in your Supabase project settings.'
        }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Resend API key found:', resendApiKey.substring(0, 10) + '...');

    const { to } = await req.json().catch(() => ({ to: null }));
    
    if (!to) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing recipient email',
          details: 'Please provide a "to" field in the request body with the recipient email address.'
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    console.log('Sending test email to:', to);

    const emailPayload = {
      from: 'Altay Studio Test <hello@example.com>',
      to: [to],
      subject: 'Test Email from Altay Studio',
      html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; background: #f1f5f9;">
  <div style="max-width: 600px; margin: 40px auto; padding: 20px;">
    <div style="background: white; border-radius: 12px; padding: 40px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
      <h1 style="margin: 0 0 20px 0; font-size: 28px; color: #0f172a;">Test Email Success!</h1>
      <p style="margin: 0 0 15px 0; font-size: 16px; color: #475569; line-height: 1.6;">
        This is a test email from <strong>Altay Studio</strong>. If you're receiving this, it means your Resend integration is working correctly!
      </p>
      <div style="margin-top: 30px; padding: 20px; background: #f0f9ff; border-left: 4px solid #3b82f6; border-radius: 6px;">
        <p style="margin: 0; font-size: 14px; color: #1e40af;">
          <strong>✅ Email System Status:</strong> Operational
        </p>
        <p style="margin: 10px 0 0 0; font-size: 13px; color: #475569;">
          Sent: ${new Date().toLocaleString()}
        </p>
      </div>
      <div style="margin-top: 30px; padding-top: 30px; border-top: 1px solid #e2e8f0; text-align: center;">
        <p style="margin: 0; font-size: 13px; color: #94a3b8;">Altay Studio - Demo City, ST</p>
      </div>
    </div>
  </div>
</body>
</html>`,
    };

    console.log('Sending email via Resend API...');
    console.log('Email payload:', {
      from: emailPayload.from,
      to: emailPayload.to,
      subject: emailPayload.subject
    });

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailPayload),
    });

    console.log('Resend API response status:', resendResponse.status);

    if (!resendResponse.ok) {
      const error = await resendResponse.text();
      console.error('Resend API returned error:', error);
      return new Response(
        JSON.stringify({ 
          error: 'Resend API error',
          status: resendResponse.status,
          details: error
        }),
        {
          status: resendResponse.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const resendData = await resendResponse.json();
    console.log('Email sent successfully! Resend response:', resendData);

    return new Response(
      JSON.stringify({ 
        success: true,
        emailId: resendData.id,
        message: 'Test email sent successfully!',
        sentTo: to
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('=== EMAIL SENDING ERROR ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        stack: error.stack
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});