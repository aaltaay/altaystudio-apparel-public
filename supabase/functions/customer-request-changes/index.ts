import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

async function sendChangeRequestNotificationEmail(
  adminEmail: string,
  customerName: string,
  orderReference: string,
  changeRequest: string
): Promise<void> {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!resendApiKey) {
    console.error("RESEND_API_KEY not configured, skipping email");
    return;
  }

  const siteUrl = Deno.env.get("SITE_URL") || "https://demo-apparel.example.com";
  const adminUrl = `${siteUrl}/admin`;

  const htmlEmail = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Design Change Request</title>
</head>
<body style="margin: 0; padding: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f1f5f9;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); overflow: hidden;">
      <div style="background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); padding: 40px 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 32px; color: white; font-weight: 800;">Changes Requested</h1>
        <p style="margin: 12px 0 0 0; font-size: 16px; color: #fef3c7;">Customer has requested design revisions</p>
      </div>

      <div style="padding: 40px 30px;">
        <div style="background: #fffbeb; border: 2px solid #f59e0b; border-radius: 12px; padding: 24px; margin-bottom: 30px; text-align: center;">
          <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Order Reference</p>
          <p style="margin: 0; font-size: 28px; font-weight: 700; color: #d97706;">${orderReference}</p>
        </div>

        <p style="margin: 0 0 20px 0; font-size: 16px; color: #334155; line-height: 1.6;">
          <strong>${customerName}</strong> has requested changes to their design mockup. Please review their feedback below:
        </p>

        <div style="background: #f8fafc; border-left: 4px solid #f59e0b; border-radius: 0 8px 8px 0; padding: 20px; margin: 24px 0;">
          <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 600; color: #64748b;">Customer's Change Request:</p>
          <p style="margin: 0; font-size: 15px; color: #334155; line-height: 1.6; white-space: pre-wrap;">${changeRequest}</p>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${adminUrl}" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; text-decoration: none; border-radius: 12px; font-size: 16px; font-weight: 600;">Review in Admin Dashboard</a>
        </div>

        <p style="margin: 30px 0 0 0; font-size: 14px; color: #64748b; line-height: 1.6; text-align: center;">
          The order has been moved back to the mockup stage. Please revise the design and send updated mockups to the customer.
        </p>
      </div>

      <div style="background: #f8fafc; padding: 24px 30px; border-top: 1px solid #e2e8f0; text-align: center;">
        <p style="margin: 0; font-size: 13px; color: #94a3b8;">Altay Studio Admin Notification</p>
      </div>
    </div>
  </div>
</body>
</html>`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Altay Studio <hello@example.com>",
        to: [adminEmail],
        subject: `Design Changes Requested - ${orderReference}`,
        html: htmlEmail,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Failed to send change request notification email:", error);
    } else {
      console.log("Change request notification email sent successfully");
    }
  } catch (error) {
    console.error("Error sending change request notification email:", error);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { orderReference, reason } = await req.json();

    if (!orderReference) {
      return new Response(
        JSON.stringify({ error: "orderReference is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!reason || reason.trim().length < 10) {
      return new Response(
        JSON.stringify({ error: "Please provide a detailed reason for the changes" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: order, error: fetchError } = await supabase
      .from("admin_orders")
      .select("id, order_status, order_reference, customer_name, customer_email")
      .eq("order_reference", orderReference.toUpperCase())
      .maybeSingle();

    if (fetchError) throw fetchError;

    if (!order) {
      return new Response(
        JSON.stringify({ error: "Order not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validChangeStatuses = ["waiting_for_approval", "waiting_for_customer"];
    if (!validChangeStatuses.includes(order.order_status)) {
      return new Response(
        JSON.stringify({
          error: "Order is not in a state that allows change requests",
          currentStatus: order.order_status
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const previousStatus = order.order_status;
    const newStatus = "send_mockups";

    const { error: updateError } = await supabase
      .from("admin_orders")
      .update({ order_status: newStatus })
      .eq("id", order.id);

    if (updateError) throw updateError;

    const { error: historyError } = await supabase
      .from("order_status_history")
      .insert({
        order_id: order.id,
        previous_status: previousStatus,
        new_status: newStatus,
        changed_by: "customer",
        notes: `Customer requested changes: ${reason.trim()}`,
      });

    if (historyError) {
      console.error("Failed to record status history:", historyError);
    }

    const { error: messageError } = await supabase
      .from("order_messages")
      .insert({
        order_id: order.id,
        sender_type: "customer",
        sender_name: order.customer_name,
        message: `Design Change Request:\n\n${reason.trim()}`,
        is_read: false,
      });

    if (messageError) {
      console.error("Failed to create message:", messageError);
    }

    await sendChangeRequestNotificationEmail(
      "hello@example.com",
      order.customer_name,
      order.order_reference,
      reason.trim()
    );

    return new Response(
      JSON.stringify({
        success: true,
        message: "Change request submitted successfully",
        newStatus: "send_mockups"
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Customer request changes error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});