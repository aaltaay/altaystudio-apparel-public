import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ArtworkFile {
  filename: string;
  storagePath: string;
  placement: string;
}

interface SizeQuantityItem {
  size: string;
  quantity: number;
  surcharge: number;
}

interface CartItemData {
  productName: string;
  printType: string;
  color: string;
  size: string;
  quantity: number;
  notes?: string;
  artworkFiles: ArtworkFile[];
  sizeQuantities?: SizeQuantityItem[];
  orderType?: 'custom' | 'store' | 'mixed';
  productImage?: string;
}

interface InvoiceData {
  orderReference: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  paymentStatus: string;
  orderDate: string;
  cartItems: CartItemData[];
  deliveryMethod: string;
  pickupLocation?: string;
  shippingAddress?: any;
  subtotal: number;
  designFee: number;
  tax: number;
  shipping: number;
  total: number;
  isComplimentary?: boolean;
}

Deno.serve(async (req: Request) => {
  console.log('=== SEND INVOICE EMAIL FUNCTION CALLED ===');
  console.log('Request method:', req.method);

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    console.log('Checking for Resend API key...');
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    if (!resendApiKey) {
      console.error('RESEND_API_KEY environment variable not found');
      throw new Error('Resend API key not configured');
    }
    console.log('Resend API key found:', resendApiKey.substring(0, 10) + '...');

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Supabase credentials not configured');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Parsing invoice data from request...');
    const invoiceData: InvoiceData = await req.json();
    console.log('Invoice data received:', {
      orderReference: invoiceData.orderReference,
      customerEmail: invoiceData.customerEmail,
      itemCount: invoiceData.cartItems?.length || 0,
      deliveryMethod: invoiceData.deliveryMethod,
      isComplimentary: invoiceData.isComplimentary || false
    });

    const artworkUrlsMap = new Map<string, string>();
    const artworkAttachments: any[] = [];
    let totalArtworkSize = 0;

    console.log('Processing artwork files...');
    for (const item of invoiceData.cartItems) {
      if (item.artworkFiles && item.artworkFiles.length > 0) {
        for (const artwork of item.artworkFiles) {
          if (!artworkUrlsMap.has(artwork.storagePath)) {
            const { data: signedUrlData } = await supabase.storage
              .from('artwork')
              .createSignedUrl(artwork.storagePath, 604800);

            if (signedUrlData?.signedUrl) {
              artworkUrlsMap.set(artwork.storagePath, signedUrlData.signedUrl);

              try {
                const fileResponse = await fetch(signedUrlData.signedUrl);
                if (fileResponse.ok) {
                  const blob = await fileResponse.blob();
                  const fileSize = blob.size;

                  if (totalArtworkSize + fileSize < 30 * 1024 * 1024) {
                    const arrayBuffer = await blob.arrayBuffer();
                    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
                    
                    artworkAttachments.push({
                      filename: artwork.filename,
                      content: base64,
                      type: blob.type || 'application/octet-stream',
                    });
                    totalArtworkSize += fileSize;
                  }
                }
              } catch (e) {
                console.error('Failed to attach artwork file:', e);
              }
            }
          }
        }
      }
    }

    const siteUrl = Deno.env.get('SITE_URL') || 'https://demo-apparel.example.com';
    const trackingUrl = `${siteUrl}/order/${invoiceData.orderReference}`;

    console.log('Generating HTML email...');
    const htmlEmail = generateEmailHTML(invoiceData, artworkUrlsMap, trackingUrl);

    const isComplimentary = invoiceData.isComplimentary === true;
    const emailSubject = isComplimentary
      ? `Complimentary Order Confirmation - ${invoiceData.orderReference}`
      : `Order Confirmation - ${invoiceData.orderReference}`;

    const emailPayload: any = {
      from: 'Altay Studio <hello@example.com>',
      to: [invoiceData.customerEmail],
      bcc: ['hello@example.com'],
      subject: emailSubject,
      html: htmlEmail,
      attachments: artworkAttachments.length > 0 ? artworkAttachments : undefined,
    };

    console.log('Sending email via Resend API...');
    console.log('Email payload:', {
      from: emailPayload.from,
      to: emailPayload.to,
      bcc: emailPayload.bcc,
      subject: emailPayload.subject,
      attachmentCount: emailPayload.attachments?.length || 0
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
      console.error('Response status:', resendResponse.status);
      throw new Error(`Resend API error: ${error}`);
    }

    const resendData = await resendResponse.json();
    console.log('Email sent successfully! Resend response:', resendData);

    return new Response(
      JSON.stringify({ success: true, emailId: resendData.id }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error: any) {
    console.error('=== EMAIL SENDING ERROR ===');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    console.error('Error details:', JSON.stringify(error, null, 2));
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function generateEmailHTML(data: InvoiceData, artworkUrls: Map<string, string>, trackingUrl: string): string {
  const isComplimentary = data.isComplimentary === true;
  const pickupLocations: any = {
    'demo-city': { name: 'Demo City', address: 'Demo City, ST 12345' }
  };

  let deliveryInfo = '';
  if (data.deliveryMethod === 'pickup' && data.pickupLocation) {
    const loc = pickupLocations[data.pickupLocation];
    deliveryInfo = `<div style="margin-top: 25px; padding: 20px; background: #f0f9ff; border-left: 4px solid #3b82f6; border-radius: 8px;">
      <h3 style="margin: 0 0 12px 0; font-size: 16px; color: #1e40af; font-weight: 600;">Pickup Location</h3>
      <p style="margin: 0; font-size: 15px; font-weight: 700; color: #1e293b;">${loc.name}</p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #475569; line-height: 1.5;">${loc.address}</p>
    </div>`;
  } else if (data.deliveryMethod === 'shipping' && data.shippingAddress) {
    const addr = data.shippingAddress;
    deliveryInfo = `<div style="margin-top: 25px; padding: 20px; background: #f0fdf4; border-left: 4px solid #10b981; border-radius: 8px;">
      <h3 style="margin: 0 0 12px 0; font-size: 16px; color: #059669; font-weight: 600;">Shipping To${isComplimentary ? ' (Free Delivery)' : ''}</h3>
      <p style="margin: 0; font-size: 15px; font-weight: 700; color: #1e293b;">${addr.name || data.customerName}</p>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: #475569; line-height: 1.6;">
        ${addr.line1}<br>
        ${addr.line2 ? `${addr.line2}<br>` : ''}
        ${addr.city}, ${addr.state} ${addr.postal_code}<br>
        ${addr.country}
      </p>
    </div>`;
  }

  let itemsHTML = '';
  for (const item of data.cartItems) {
    const isStoreItem = item.orderType === 'store';

    let artworkHTML = '';
    if (!isStoreItem && item.artworkFiles && item.artworkFiles.length > 0) {
      artworkHTML = '<div style="margin-top: 15px; padding: 15px; background: #fefce8; border-radius: 8px;">';
      artworkHTML += '<p style="margin: 0 0 12px 0; font-size: 13px; font-weight: 700; color: #854d0e;">Artwork Files:</p>';

      for (const artwork of item.artworkFiles) {
        if (!artwork || !artwork.storagePath) continue;
        const signedUrl = artworkUrls.get(artwork.storagePath) || '#';
        artworkHTML += `<div style="margin-bottom: 12px; padding: 10px; background: white; border-radius: 6px;">
          <p style="margin: 0 0 6px 0; font-size: 13px; font-weight: 600; color: #1e293b;">${artwork.filename || 'Artwork'}</p>
          <p style="margin: 0 0 8px 0; font-size: 12px; color: #64748b;">Placement: <strong>${artwork.placement || 'Unknown'}</strong></p>
          <a href="${signedUrl}" style="display: inline-block; padding: 6px 12px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 600;">Download File</a>
          <p style="margin: 8px 0 0 0; font-size: 11px; color: #94a3b8;">Link expires in 7 days</p>
        </div>`;
      }
      artworkHTML += '</div>';
    }

    const hasSizeBreakdownEmail = item.sizeQuantities && item.sizeQuantities.length > 0;
    let sizeInfoEmailHTML = '';
    if (hasSizeBreakdownEmail) {
      const sizeList = item.sizeQuantities!.map(sq => `${sq.size}: ${sq.quantity}`).join(', ');
      sizeInfoEmailHTML = `<p style="margin: 8px 0 0 0; font-size: 14px; color: #64748b;">Color: <strong>${item.color || 'N/A'}</strong></p>
        <p style="margin: 8px 0 0 0; font-size: 14px; color: #64748b;">Sizes: <strong>${sizeList}</strong></p>`;
    } else {
      sizeInfoEmailHTML = `<p style="margin: 8px 0 0 0; font-size: 14px; color: #64748b;">Color: <strong>${item.color || 'N/A'}</strong> | Size: <strong>${item.size || 'N/A'}</strong></p>`;
    }

    const itemTypeBadge = isStoreItem
      ? '<span style="padding: 2px 8px; background: #f0fdf4; color: #166534; border-radius: 4px; font-size: 11px; font-weight: 600; margin-left: 8px;">Shop Item</span>'
      : '';

    const printTypeDisplay = isStoreItem ? 'Ready to Ship' : (item.printType || 'Print');

    itemsHTML += `<div style="margin-bottom: 25px; padding: 20px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
        <h3 style="margin: 0; font-size: 17px; font-weight: 700; color: #0f172a;">${item.productName || 'Product'}${itemTypeBadge}</h3>
        <span style="padding: 4px 12px; background: #dbeafe; color: #1e40af; border-radius: 6px; font-size: 13px; font-weight: 600;">Qty: ${item.quantity || 1}</span>
      </div>
      <p style="margin: 8px 0 0 0; font-size: 14px; color: ${isStoreItem ? '#059669' : '#2563eb'}; font-weight: 600;">${printTypeDisplay}</p>
      ${sizeInfoEmailHTML}
      ${item.notes ? `<p style="margin: 12px 0 0 0; padding: 12px; font-size: 13px; color: #475569; background: white; border-left: 3px solid #cbd5e1; border-radius: 6px; font-style: italic;">${item.notes}</p>` : ''}
      ${artworkHTML}
    </div>`;
  }

  const headerGradient = isComplimentary
    ? 'linear-gradient(135deg, #059669 0%, #10b981 100%)'
    : 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)';

  const successBannerBg = isComplimentary ? '#ecfdf5' : '#f0fdf4';
  const successBannerBorder = isComplimentary ? '#10b981' : '#86efac';
  const successBannerTextColor = isComplimentary ? '#059669' : '#166534';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${isComplimentary ? 'Complimentary Order Confirmation' : 'Order Confirmation'}</title>
</head>
<body style="margin: 0; padding: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f1f5f9;">
  <div style="max-width: 650px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); overflow: hidden;">
      <div style="background: ${headerGradient}; padding: 40px 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 36px; color: white; font-weight: 800;">Altay Studio</h1>
        <p style="margin: 12px 0 0 0; font-size: 16px; color: ${isComplimentary ? '#d1fae5' : '#dbeafe'};">${isComplimentary ? 'Complimentary Order' : 'Order Confirmation'}</p>
      </div>

      <div style="padding: 40px 30px;">
        <div style="background: ${successBannerBg}; border: 2px solid ${successBannerBorder}; border-radius: 12px; padding: 20px; margin-bottom: 20px; text-align: center;">
          <p style="margin: 0; font-size: 15px; color: ${successBannerTextColor}; font-weight: 600;">${isComplimentary ? 'Your complimentary order has been placed!' : 'Payment Successful!'}</p>
          <p style="margin: 8px 0 0 0; font-size: 13px; color: ${isComplimentary ? '#047857' : '#15803d'};">${isComplimentary ? 'Thank you for being part of Altay Studio!' : 'Your order has been confirmed'}</p>
        </div>

        <div style="text-align: center; margin-bottom: 30px;">
          <a href="${trackingUrl}" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: white; text-decoration: none; border-radius: 10px; font-size: 16px; font-weight: 700; box-shadow: 0 4px 14px rgba(37, 99, 235, 0.4);">Track Your Order</a>
          <p style="margin: 12px 0 0 0; font-size: 13px; color: #64748b;">View order status, approve designs, and message our team</p>
        </div>

        <div style="background: #fafafa; padding: 25px; border-radius: 12px; margin-bottom: 30px;">
          <div style="margin-bottom: 20px;">
            <p style="margin: 0; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Order Reference</p>
            <p style="margin: 6px 0 0 0; font-size: 22px; font-weight: 800; color: #0f172a;">${data.orderReference}</p>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            <div>
              <p style="margin: 0; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Date</p>
              <p style="margin: 6px 0 0 0; font-size: 15px; font-weight: 600; color: #1e293b;">${data.orderDate}</p>
            </div>
            <div>
              <p style="margin: 0; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Status</p>
              <p style="margin: 6px 0 0 0; font-size: 15px; font-weight: 600; color: #10b981;">${data.paymentStatus}</p>
            </div>
          </div>
          <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
            <p style="margin: 0; font-size: 13px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Customer</p>
            <p style="margin: 6px 0 0 0; font-size: 15px; font-weight: 600; color: #1e293b;">${data.customerName}</p>
            <p style="margin: 4px 0 0 0; font-size: 14px; color: #64748b;">${data.customerEmail}</p>
            ${data.customerPhone ? `<p style="margin: 4px 0 0 0; font-size: 14px; color: #64748b;">${data.customerPhone}</p>` : ''}
          </div>
        </div>

        ${deliveryInfo}

        <div style="margin-top: 40px;">
          <h2 style="margin: 0 0 25px 0; font-size: 22px; font-weight: 800; color: #0f172a;">Your Order</h2>
          ${itemsHTML}
        </div>

        <div style="background: ${isComplimentary ? 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)'}; padding: 25px; border-radius: 12px; margin-top: 30px; ${isComplimentary ? 'border: 2px solid #10b981;' : ''}">
          ${isComplimentary ? `
          <div style="text-align: center; margin-bottom: 15px;">
            <p style="margin: 0; font-size: 18px; font-weight: 700; color: #059669;">Complimentary Order</p>
            <p style="margin: 8px 0 0 0; font-size: 14px; color: #047857;">No payment required</p>
          </div>
          <div style="display: flex; justify-content: space-between; padding-top: 15px; border-top: 2px solid #10b981;">
            <span style="font-size: 20px; font-weight: 800; color: #0f172a;">Order Total</span>
            <span style="font-size: 24px; font-weight: 800; color: #059669;">$0.00</span>
          </div>
          ` : `
          <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
            <span style="font-size: 14px; color: #64748b;">Subtotal</span>
            <span style="font-size: 14px; font-weight: 600; color: #1e293b;">$${data.subtotal.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
            <span style="font-size: 14px; color: #64748b;">Shipping</span>
            <span style="font-size: 14px; font-weight: 600; color: #1e293b;">${data.shipping > 0 ? `$${data.shipping.toFixed(2)}` : 'Free'}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding-top: 20px; border-top: 2px solid #cbd5e1;">
            <span style="font-size: 20px; font-weight: 800; color: #0f172a;">Total Paid</span>
            <span style="font-size: 24px; font-weight: 800; color: #2563eb;">$${data.total.toFixed(2)}</span>
          </div>
          `}
        </div>

        <div style="margin-top: 30px; padding-top: 30px; border-top: 1px solid #e2e8f0; text-align: center;">
          <p style="margin: 0; font-size: 16px; font-weight: 600; color: #1e293b;">Thank you for choosing Altay Studio!</p>
        </div>
      </div>
    </div>

    <div style="text-align: center; padding: 30px 20px;">
      <p style="margin: 0; font-size: 13px; color: #94a3b8;">2025 Altay Studio. Made with care in Demo City, ST.</p>
    </div>
  </div>
</body>
</html>`;
}
