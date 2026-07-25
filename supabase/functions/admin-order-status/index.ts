import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Secret",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

type OrderStatus =
  | "order_received"
  | "send_mockups"
  | "waiting_for_customer"
  | "in_production"
  | "shipped"
  | "on_hold";

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  order_received: ["send_mockups", "waiting_for_customer", "on_hold"],
  send_mockups: ["waiting_for_customer", "on_hold"],
  waiting_for_customer: ["in_production", "send_mockups", "on_hold"],
  in_production: ["shipped", "on_hold"],
  shipped: [],
  on_hold: ["order_received", "send_mockups", "waiting_for_customer", "in_production"],
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  order_received: "Order Received",
  send_mockups: "Preparing Mockups",
  waiting_for_customer: "Awaiting Your Approval",
  in_production: "In Production",
  shipped: "Shipped",
  on_hold: "On Hold",
};

const STATUS_MESSAGES: Record<OrderStatus, string> = {
  order_received: "Thank you for your order! Our team is preparing your design mockups.",
  send_mockups: "Our design team is preparing mockups of your custom print. This usually takes 1-2 business days.",
  waiting_for_customer: "Please review your mockups and approve the design to proceed to production.",
  in_production: "Your custom items are being printed. This typically takes 3-5 business days.",
  shipped: "Your order has been shipped! You should receive it within 3-7 business days.",
  on_hold: "Your order is temporarily on hold. Please contact us for more information.",
};

async function sendStatusUpdateEmail(
  customerEmail: string,
  customerName: string,
  orderReference: string,
  newStatus: OrderStatus,
  trackingUrl: string
): Promise<void> {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!resendApiKey) {
    console.error("RESEND_API_KEY not configured, skipping email");
    return;
  }

  const statusLabel = STATUS_LABELS[newStatus] || newStatus;
  const statusMessage = STATUS_MESSAGES[newStatus] || "";

  const htmlEmail = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Status Update</title>
</head>
<body style="margin: 0; padding: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f1f5f9;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); overflow: hidden;">
      <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); padding: 40px 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 32px; color: white; font-weight: 800;">Altay Studio</h1>
        <p style="margin: 12px 0 0 0; font-size: 16px; color: #dbeafe;">Order Status Update</p>
      </div>

      <div style="padding: 40px 30px;">
        <p style="margin: 0 0 20px 0; font-size: 16px; color: #334155;">Hi ${customerName},</p>

        <p style="margin: 0 0 30px 0; font-size: 16px; color: #334155; line-height: 1.6;">
          Great news! Your order <strong style="color: #0f172a;">${orderReference}</strong> has been updated.
        </p>

        <div style="background: #f0f9ff; border: 2px solid #3b82f6; border-radius: 12px; padding: 24px; margin-bottom: 30px; text-align: center;">
          <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">Current Status</p>
          <p style="margin: 0; font-size: 24px; font-weight: 700; color: #1e40af;">${statusLabel}</p>
        </div>

        <p style="margin: 0 0 30px 0; font-size: 16px; color: #475569; line-height: 1.6;">
          ${statusMessage}
        </p>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${trackingUrl}" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; text-decoration: none; border-radius: 12px; font-size: 16px; font-weight: 600;">Track Your Order</a>
        </div>

        <p style="margin: 30px 0 0 0; font-size: 14px; color: #64748b; line-height: 1.6;">
          You can track your order status anytime by visiting:<br>
          <a href="${trackingUrl}" style="color: #2563eb;">${trackingUrl}</a>
        </p>
      </div>

      <div style="background: #f8fafc; padding: 24px 30px; border-top: 1px solid #e2e8f0;">
        <p style="margin: 0 0 16px 0; font-size: 14px; color: #64748b; text-align: center;">Questions about your order?</p>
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

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Altay Studio <hello@example.com>",
        to: [customerEmail],
        subject: `Order Update: ${statusLabel} - ${orderReference}`,
        html: htmlEmail,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Failed to send status update email:", error);
    } else {
      console.log("Status update email sent successfully to:", customerEmail);
    }
  } catch (error) {
    console.error("Error sending status update email:", error);
  }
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

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { orderId, newStatus, notifyCustomer, notes, changedBy = "admin" } = await req.json();

    if (!orderId || !newStatus) {
      return new Response(
        JSON.stringify({ error: "orderId and newStatus are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: currentOrder, error: fetchError } = await supabase
      .from("admin_orders")
      .select("id, order_status, order_reference, customer_name, customer_email, payment_status")
      .eq("id", orderId)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!currentOrder) {
      return new Response(
        JSON.stringify({ error: "Order not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (currentOrder.payment_status === "unpaid") {
      return new Response(
        JSON.stringify({ error: "Cannot change status of unpaid orders. Payment must be completed first." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const currentStatus = currentOrder.order_status as OrderStatus;
    const validNextStatuses = VALID_TRANSITIONS[currentStatus] || [];

    if (!validNextStatuses.includes(newStatus as OrderStatus)) {
      return new Response(
        JSON.stringify({
          error: `Invalid status transition from '${currentStatus}' to '${newStatus}'`,
          validTransitions: validNextStatuses,
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: updatedOrder, error: updateError } = await supabase
      .from("admin_orders")
      .update({ order_status: newStatus })
      .eq("id", orderId)
      .select()
      .single();

    if (updateError) throw updateError;

    const { error: historyError } = await supabase
      .from("order_status_history")
      .insert({
        order_id: orderId,
        previous_status: currentStatus,
        new_status: newStatus,
        changed_by: changedBy,
        notes: notes || "",
      });

    if (historyError) {
      console.error("Failed to record status history:", historyError);
    }

    if (notifyCustomer && currentOrder.customer_email) {
      const siteUrl = Deno.env.get("SITE_URL") || "https://demo-apparel.example.com";
      const trackingUrl = `${siteUrl}/order/${currentOrder.order_reference}`;

      await sendStatusUpdateEmail(
        currentOrder.customer_email,
        currentOrder.customer_name,
        currentOrder.order_reference,
        newStatus as OrderStatus,
        trackingUrl
      );
    }

    return new Response(
      JSON.stringify(updatedOrder),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Admin order status error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});