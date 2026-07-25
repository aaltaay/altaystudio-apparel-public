import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface Attachment {
  name: string;
  storage_path: string;
  mime_type: string;
  size: number;
}

interface Message {
  id: string;
  order_id: string;
  sender_type: "customer" | "admin";
  sender_name: string;
  message: string;
  attachments: Attachment[];
  is_read: boolean;
  created_at: string;
}

async function sendMessageNotificationEmail(
  recipientEmail: string,
  recipientName: string,
  senderName: string,
  orderReference: string,
  messagePreview: string,
  isAdmin: boolean
): Promise<void> {
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  if (!resendApiKey) {
    console.error("RESEND_API_KEY not configured, skipping email");
    return;
  }

  const siteUrl = Deno.env.get("SITE_URL") || "https://demo-apparel.example.com";
  const viewUrl = isAdmin 
    ? `${siteUrl}/admin` 
    : `${siteUrl}/order/${orderReference}`;

  const truncatedMessage = messagePreview.length > 200 
    ? messagePreview.substring(0, 200) + "..." 
    : messagePreview;

  const subjectLine = isAdmin
    ? `New Message from Customer - ${orderReference}`
    : `New Message About Your Order - ${orderReference}`;

  const headerText = isAdmin
    ? "New Customer Message"
    : "New Message From Altay Studio";

  const htmlEmail = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subjectLine}</title>
</head>
<body style="margin: 0; padding: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f1f5f9;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); overflow: hidden;">
      <div style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); padding: 40px 30px; text-align: center;">
        <h1 style="margin: 0; font-size: 28px; color: white; font-weight: 800;">${headerText}</h1>
        <p style="margin: 12px 0 0 0; font-size: 16px; color: #dbeafe;">Order: ${orderReference}</p>
      </div>

      <div style="padding: 40px 30px;">
        <p style="margin: 0 0 20px 0; font-size: 16px; color: #334155;">Hi ${recipientName},</p>
        
        <p style="margin: 0 0 20px 0; font-size: 16px; color: #334155; line-height: 1.6;">
          You have a new message from <strong>${senderName}</strong>:
        </p>

        <div style="background: #f8fafc; border-left: 4px solid #3b82f6; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
          <p style="margin: 0; font-size: 15px; color: #475569; line-height: 1.6; font-style: italic;">
            "${truncatedMessage}"
          </p>
        </div>

        <div style="text-align: center; margin: 30px 0;">
          <a href="${viewUrl}" style="display: inline-block; padding: 16px 32px; background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; text-decoration: none; border-radius: 12px; font-size: 16px; font-weight: 600;">View Message & Reply</a>
        </div>
      </div>

      <div style="background: #f8fafc; padding: 24px 30px; border-top: 1px solid #e2e8f0; text-align: center;">
        <p style="margin: 0; font-size: 13px; color: #94a3b8;">Altay Studio - Custom Apparel Printing</p>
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
        to: [recipientEmail],
        subject: subjectLine,
        html: htmlEmail,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Failed to send message notification email:", error);
    } else {
      console.log("Message notification email sent successfully to:", recipientEmail);
    }
  } catch (error) {
    console.error("Error sending message notification email:", error);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const url = new URL(req.url);

    if (req.method === "GET") {
      const orderReference = url.searchParams.get("ref");
      const orderId = url.searchParams.get("orderId");

      if (!orderReference && !orderId) {
        return new Response(
          JSON.stringify({ error: "Order reference or orderId is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      let actualOrderId = orderId;

      if (orderReference && !orderId) {
        const { data: order } = await supabase
          .from("admin_orders")
          .select("id")
          .eq("order_reference", orderReference.toUpperCase())
          .maybeSingle();

        if (!order) {
          return new Response(
            JSON.stringify({ error: "Order not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        actualOrderId = order.id;
      }

      const { data: messages, error: messagesError } = await supabase
        .from("order_messages")
        .select("*")
        .eq("order_id", actualOrderId)
        .order("created_at", { ascending: true });

      if (messagesError) throw messagesError;

      const messagesWithUrls = await Promise.all(
        (messages || []).map(async (msg: Message) => {
          if (msg.attachments && msg.attachments.length > 0) {
            const attachmentsWithUrls = await Promise.all(
              msg.attachments.map(async (attachment: Attachment) => {
                const { data: signedUrlData } = await supabase.storage
                  .from("artwork")
                  .createSignedUrl(attachment.storage_path, 3600);

                return {
                  ...attachment,
                  url: signedUrlData?.signedUrl || null,
                };
              })
            );
            return { ...msg, attachments: attachmentsWithUrls };
          }
          return msg;
        })
      );

      return new Response(
        JSON.stringify({ messages: messagesWithUrls }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "POST") {
      const contentType = req.headers.get("content-type") || "";
      
      let orderReference: string | null = null;
      let orderId: string | null = null;
      let senderType: "customer" | "admin" = "customer";
      let senderName: string = "";
      let message: string = "";
      const attachments: Attachment[] = [];

      if (contentType.includes("multipart/form-data")) {
        const formData = await req.formData();
        orderReference = formData.get("orderReference") as string;
        orderId = formData.get("orderId") as string;
        senderType = (formData.get("senderType") as "customer" | "admin") || "customer";
        senderName = formData.get("senderName") as string;
        message = formData.get("message") as string;

        const files = formData.getAll("files") as File[];
        for (const file of files) {
          if (file && file.size > 0) {
            const timestamp = Date.now();
            const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
            const storagePath = `message-attachments/${orderReference || orderId}/${timestamp}_${safeName}`;

            const arrayBuffer = await file.arrayBuffer();
            const { error: uploadError } = await supabase.storage
              .from("artwork")
              .upload(storagePath, arrayBuffer, {
                contentType: file.type,
                upsert: false,
              });

            if (uploadError) {
              console.error("File upload error:", uploadError);
              continue;
            }

            attachments.push({
              name: file.name,
              storage_path: storagePath,
              mime_type: file.type,
              size: file.size,
            });
          }
        }
      } else {
        const body = await req.json();
        orderReference = body.orderReference;
        orderId = body.orderId;
        senderType = body.senderType || "customer";
        senderName = body.senderName;
        message = body.message;
      }

      if (!orderReference && !orderId) {
        return new Response(
          JSON.stringify({ error: "Order reference or orderId is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!message || !message.trim()) {
        return new Response(
          JSON.stringify({ error: "Message is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      let actualOrderId = orderId;
      let order: any = null;

      if (orderReference) {
        const { data: orderData } = await supabase
          .from("admin_orders")
          .select("id, customer_name, customer_email, order_reference")
          .eq("order_reference", orderReference.toUpperCase())
          .maybeSingle();

        if (!orderData) {
          return new Response(
            JSON.stringify({ error: "Order not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        actualOrderId = orderData.id;
        order = orderData;
      } else if (orderId) {
        const { data: orderData } = await supabase
          .from("admin_orders")
          .select("id, customer_name, customer_email, order_reference")
          .eq("id", orderId)
          .maybeSingle();

        if (!orderData) {
          return new Response(
            JSON.stringify({ error: "Order not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        order = orderData;
      }

      const finalSenderName = senderName || (senderType === "admin" ? "Altay Studio" : order?.customer_name || "Customer");

      const { data: newMessage, error: insertError } = await supabase
        .from("order_messages")
        .insert({
          order_id: actualOrderId,
          sender_type: senderType,
          sender_name: finalSenderName,
          message: message.trim(),
          attachments: attachments,
          is_read: false,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      if (senderType === "customer" && order) {
        await sendMessageNotificationEmail(
          "hello@example.com",
          "Altay Studio Team",
          order.customer_name,
          order.order_reference,
          message.trim(),
          true
        );
      } else if (senderType === "admin" && order?.customer_email) {
        await sendMessageNotificationEmail(
          order.customer_email,
          order.customer_name,
          "Altay Studio",
          order.order_reference,
          message.trim(),
          false
        );
      }

      return new Response(
        JSON.stringify({ success: true, message: newMessage }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "PATCH") {
      const { orderId, markAsRead, senderType } = await req.json();

      if (!orderId) {
        return new Response(
          JSON.stringify({ error: "orderId is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (markAsRead) {
        const oppositeType = senderType === "admin" ? "customer" : "admin";
        const { error: updateError } = await supabase
          .from("order_messages")
          .update({ is_read: true })
          .eq("order_id", orderId)
          .eq("sender_type", oppositeType)
          .eq("is_read", false);

        if (updateError) throw updateError;
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Order messages error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});