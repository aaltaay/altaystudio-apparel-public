import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Secret",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface SendMockupRequest {
  orderId: string;
  customerEmail: string;
  personalMessage?: string;
}

interface MockupData {
  id: string;
  storage_path: string;
  file_name: string;
  placement: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }



    const authError = await requireAdminAuth(req);
    if (authError) return authError;
  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      throw new Error("RESEND_API_KEY not configured");
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { orderId, customerEmail, personalMessage }: SendMockupRequest = await req.json();

    if (!orderId || !customerEmail) {
      return new Response(
        JSON.stringify({ error: "orderId and customerEmail are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: order, error: orderError } = await supabase
      .from("admin_orders")
      .select("id, order_reference, customer_name, customer_email, order_status, product_type, color, quantity")
      .eq("id", orderId)
      .maybeSingle();

    if (orderError) throw orderError;
    if (!order) {
      return new Response(
        JSON.stringify({ error: "Order not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: mockups, error: mockupsError } = await supabase
      .from("order_artwork")
      .select("id, storage_path, file_name, placement")
      .eq("order_id", orderId)
      .eq("file_type", "mockup");

    if (mockupsError) throw mockupsError;

    if (!mockups || mockups.length === 0) {
      return new Response(
        JSON.stringify({ error: "No mockups found for this order" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mockupUrls: { url: string; fileName: string; placement: string }[] = [];
    for (const mockup of mockups as MockupData[]) {
      const { data: signedUrlData } = await supabase.storage
        .from("artwork")
        .createSignedUrl(mockup.storage_path, 604800);

      if (signedUrlData?.signedUrl) {
        mockupUrls.push({
          url: signedUrlData.signedUrl,
          fileName: mockup.file_name,
          placement: mockup.placement,
        });
      }
    }

    if (mockupUrls.length === 0) {
      return new Response(
        JSON.stringify({ error: "Failed to generate mockup URLs" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const siteUrl = Deno.env.get("SITE_URL") || "https://demo-apparel.example.com";
    const approvalUrl = `${siteUrl}/order/${order.order_reference}`;

    const htmlEmail = generateMockupEmailHTML({
      customerName: order.customer_name,
      orderReference: order.order_reference,
      productType: order.product_type,
      color: order.color,
      quantity: order.quantity,
      mockupUrls,
      personalMessage,
      approvalUrl,
    });

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Altay Studio <hello@example.com>",
        to: [customerEmail],
        bcc: ["hello@example.com"],
        subject: `Your Design Mockup is Ready - ${order.order_reference}`,
        html: htmlEmail,
      }),
    });

    if (!emailResponse.ok) {
      const error = await emailResponse.text();
      console.error("Failed to send mockup email:", error);
      throw new Error(`Email sending failed: ${error}`);
    }

    const previousStatus = order.order_status;
    if (previousStatus === "mockups_pending" || previousStatus === "order_received") {
      const { error: statusError } = await supabase
        .from("admin_orders")
        .update({ order_status: "waiting_for_approval" })
        .eq("id", orderId);

      if (statusError) {
        console.error("Failed to update order status:", statusError);
      } else {
        await supabase
          .from("order_status_history")
          .insert({
            order_id: orderId,
            previous_status: previousStatus,
            new_status: "waiting_for_approval",
            changed_by: "admin",
            notes: "Mockup sent to customer for approval",
          });
      }
    }

    const { data: existingReview } = await supabase
      .from("design_reviews")
      .select("id")
      .eq("order_id", orderId)
      .maybeSingle();

    if (existingReview) {
      await supabase
        .from("design_reviews")
        .update({
          mockups_shared: true,
          mockups_shared_date: new Date().toISOString(),
        })
        .eq("order_id", orderId);
    } else {
      await supabase
        .from("design_reviews")
        .insert({
          order_id: orderId,
          mockups_shared: true,
          mockups_shared_date: new Date().toISOString(),
        });
    }

    return new Response(
      JSON.stringify({
        success: true,
        approvalUrl,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Send mockup email error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

interface EmailData {
  customerName: string;
  orderReference: string;
  productType: string;
  color: string;
  quantity: number;
  mockupUrls: { url: string; fileName: string; placement: string }[];
  personalMessage?: string;
  approvalUrl: string;
}

function generateMockupEmailHTML(data: EmailData): string {
  const mockupImagesHTML = data.mockupUrls
    .map(
      (mockup) => `
      <div style="margin-bottom: 20px; text-align: center;">
        <img src="${mockup.url}" alt="${mockup.fileName}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);" />
        <p style="margin: 8px 0 0 0; font-size: 13px; color: #64748b;">${mockup.placement || "Design Preview"}</p>
      </div>
    `
    )
    .join("");

  const personalMessageHTML = data.personalMessage
    ? `
    <div style="margin: 24px 0; padding: 20px; background: #fefce8; border-left: 4px solid #eab308; border-radius: 8px;">
      <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #854d0e;">Message from our team:</p>
      <p style="margin: 0; font-size: 15px; color: #713f12; line-height: 1.6;">${data.personalMessage}</p>
    </div>
  `
    : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Design Mockup is Ready</title>
</head>
<body style="margin: 0; padding: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f1f5f9;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); overflow: hidden;">
      <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); padding: 40px 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 32px; color: white; font-weight: 800;">Altay Studio</h1>
        <p style="margin: 12px 0 0 0; font-size: 16px; color: #dbeafe;">Your Design Mockup is Ready!</p>
      </div>

      <div style="padding: 40px 30px;">
        <p style="margin: 0 0 20px 0; font-size: 16px; color: #334155;">Hi ${data.customerName},</p>

        <p style="margin: 0 0 24px 0; font-size: 16px; color: #334155; line-height: 1.6;">
          Great news! We've finished creating the mockup for your custom order. Please review the design below and let us know if you'd like to approve it or request any changes.
        </p>

        <div style="background: #f0f9ff; border: 2px solid #3b82f6; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
            <span style="font-size: 14px; color: #64748b;">Order Reference</span>
            <span style="font-size: 14px; font-weight: 700; color: #1e40af;">${data.orderReference}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
            <span style="font-size: 14px; color: #64748b;">Product</span>
            <span style="font-size: 14px; font-weight: 600; color: #334155;">${data.productType}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
            <span style="font-size: 14px; color: #64748b;">Color</span>
            <span style="font-size: 14px; font-weight: 600; color: #334155;">${data.color}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span style="font-size: 14px; color: #64748b;">Quantity</span>
            <span style="font-size: 14px; font-weight: 600; color: #334155;">${data.quantity} items</span>
          </div>
        </div>

        ${personalMessageHTML}

        <div style="margin: 30px 0;">
          <h3 style="margin: 0 0 20px 0; font-size: 18px; font-weight: 700; color: #0f172a; text-align: center;">Your Design Preview</h3>
          ${mockupImagesHTML}
        </div>

        <div style="background: #ecfdf5; border: 2px solid #10b981; border-radius: 12px; padding: 24px; margin: 30px 0; text-align: center;">
          <h3 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #059669;">Ready to Approve?</h3>
          <p style="margin: 0 0 20px 0; font-size: 14px; color: #047857; line-height: 1.6;">
            If you're happy with the design, click the button below to approve it and we'll start production right away!
          </p>
          <a href="${data.approvalUrl}" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: white; text-decoration: none; border-radius: 12px; font-size: 16px; font-weight: 600;">Review & Approve Design</a>
        </div>

        <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 20px; margin-top: 24px;">
          <h4 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 600; color: #dc2626;">Need Changes?</h4>
          <p style="margin: 0; font-size: 14px; color: #7f1d1d; line-height: 1.6;">
            No problem! Visit the link above to view your order details and send us a message with any changes you'd like us to make.
          </p>
        </div>

        <p style="margin: 30px 0 0 0; font-size: 14px; color: #64748b; line-height: 1.6;">
          <strong>Note:</strong> The mockup images are available for 7 days. After approval, your order will move into production which typically takes 3-5 business days.
        </p>
      </div>

      <div style="background: #f8fafc; padding: 24px 30px; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0 0 16px 0; font-size: 14px; color: #64748b; text-align: center;">Questions about your mockup?</p>
        <div style="text-align: center;">
          <a href="mailto:hello@example.com" style="display: inline-block; margin: 0 8px; padding: 10px 20px; background: white; border: 1px solid #e2e8f0; color: #334155; text-decoration: none; border-radius: 8px; font-size: 14px;">Email Us</a>
          <a href="tel:+19195971165" style="display: inline-block; margin: 0 8px; padding: 10px 20px; background: white; border: 1px solid #e2e8f0; color: #334155; text-decoration: none; border-radius: 8px; font-size: 14px;">Call Us</a>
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