import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "GET") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const url = new URL(req.url);
    const orderReference = url.searchParams.get("ref");
    const sessionId = url.searchParams.get("session_id");

    if (!orderReference && !sessionId) {
      return new Response(
        JSON.stringify({ error: "Order reference or session ID is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    let query = supabase
      .from("admin_orders")
      .select(`
        id,
        order_reference,
        order_date,
        customer_name,
        order_status,
        product_type,
        quantity,
        color,
        sizes,
        shipping_method,
        payment_status,
        cart_snapshot,
        expires_at,
        total_amount,
        line_items,
        order_type,
        tracking_number,
        carrier,
        tracking_url
      `);

    if (orderReference) {
      query = query.eq("order_reference", orderReference.toUpperCase());
    } else if (sessionId) {
      query = query.eq("checkout_session_id", sessionId);
    }

    const { data: order, error: orderError } = await query.maybeSingle();

    if (orderError) throw orderError;

    if (!order) {
      return new Response(
        JSON.stringify({ error: "Order not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (order.payment_status === 'unpaid' && order.expires_at && new Date(order.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ error: "This order has expired", expired: true }),
        { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const mockups: { url: string; file_name: string; placement: string }[] = [];
    const { data: artworkData } = await supabase
      .from("order_artwork")
      .select("storage_path, file_name, placement")
      .eq("order_id", order.id)
      .eq("file_type", "mockup");

    if (artworkData && artworkData.length > 0) {
      for (const artwork of artworkData) {
        const { data: signedUrlData } = await supabase.storage
          .from("artwork")
          .createSignedUrl(artwork.storage_path, 3600);

        if (signedUrlData?.signedUrl) {
          mockups.push({
            url: signedUrlData.signedUrl,
            file_name: artwork.file_name,
            placement: artwork.placement,
          });
        }
      }
    }

    let statusHistory: { new_status: string; changed_at: string }[] = [];
    const { data: historyData } = await supabase
      .from("order_status_history")
      .select("new_status, changed_at")
      .eq("order_id", order.id)
      .order("changed_at", { ascending: false })
      .limit(10);

    if (historyData) {
      statusHistory = historyData;
    }

    const { data: messagesData } = await supabase
      .from("order_messages")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true });

    const messages: any[] = [];
    let unreadCount = 0;

    if (messagesData && messagesData.length > 0) {
      for (const msg of messagesData) {
        if (msg.sender_type === "admin" && !msg.is_read) {
          unreadCount++;
        }

        const attachmentsWithUrls = [];
        if (msg.attachments && msg.attachments.length > 0) {
          for (const attachment of msg.attachments) {
            const { data: signedUrlData } = await supabase.storage
              .from("artwork")
              .createSignedUrl(attachment.storage_path, 3600);

            attachmentsWithUrls.push({
              ...attachment,
              url: signedUrlData?.signedUrl || null,
            });
          }
        }

        messages.push({
          ...msg,
          attachments: attachmentsWithUrls,
        });
      }
    }

    const customerArtwork: { id: string; url: string; file_name: string; placement: string }[] = [];
    const { data: customerArtworkData } = await supabase
      .from("order_artwork")
      .select("id, storage_path, file_name, placement")
      .eq("order_id", order.id)
      .eq("file_type", "customer_upload");

    if (customerArtworkData && customerArtworkData.length > 0) {
      for (const artwork of customerArtworkData) {
        const { data: signedUrlData } = await supabase.storage
          .from("artwork")
          .createSignedUrl(artwork.storage_path, 3600);

        if (signedUrlData?.signedUrl) {
          customerArtwork.push({
            id: artwork.id,
            url: signedUrlData.signedUrl,
            file_name: artwork.file_name,
            placement: artwork.placement,
          });
        }
      }
    }

    const publicOrder: Record<string, unknown> = {
      order_reference: order.order_reference,
      order_date: order.order_date,
      customer_name: order.customer_name,
      order_status: order.order_status,
      product_type: order.product_type,
      quantity: order.quantity,
      color: order.color,
      sizes: order.sizes,
      shipping_method: order.shipping_method,
      payment_status: order.payment_status || 'paid',
      tracking_number: order.tracking_number,
      carrier: order.carrier,
      tracking_url: order.tracking_url,
      mockups: mockups.length > 0 ? mockups : undefined,
      status_history: statusHistory.length > 0 ? statusHistory : undefined,
      messages: messages.length > 0 ? messages : [],
      unread_message_count: unreadCount,
      customer_artwork: customerArtwork,
      order_type: order.order_type,
    };

    if (order.payment_status === 'unpaid') {
      publicOrder.cart_snapshot = order.cart_snapshot;
      publicOrder.expires_at = order.expires_at;
      publicOrder.total_amount = order.total_amount;
      publicOrder.line_items = order.line_items;
    }

    return new Response(
      JSON.stringify(publicOrder),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Public order lookup error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});