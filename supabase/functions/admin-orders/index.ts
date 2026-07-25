import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Secret",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }



    const authError = await requireAdminAuth(req);
    if (authError) return authError;
  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);
    const orderId = pathParts.length > 2 ? pathParts[2] : null;

    if (req.method === "GET") {
      const sessionId = url.searchParams.get("session_id");

      if (sessionId) {
        const { data: order, error } = await supabase
          .from("admin_orders")
          .select("id, order_reference, checkout_session_id")
          .eq("checkout_session_id", sessionId)
          .maybeSingle();

        if (error) throw error;
        if (!order) {
          return new Response(
            JSON.stringify({ error: "Order not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({ order_reference: order.order_reference }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (orderId) {
        const { data: order, error } = await supabase
          .from("admin_orders")
          .select(`
            *,
            artwork:order_artwork(*),
            design_review:design_reviews(*),
            status_history:order_status_history(*)
          `)
          .eq("id", orderId)
          .maybeSingle();

        if (error) throw error;
        if (!order) {
          return new Response(
            JSON.stringify({ error: "Order not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const { count: unreadCount } = await supabase
          .from("order_messages")
          .select("*", { count: "exact", head: true })
          .eq("order_id", orderId)
          .eq("sender_type", "customer")
          .eq("is_read", false);

        return new Response(
          JSON.stringify({ ...order, unread_message_count: unreadCount || 0 }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const filter = url.searchParams.get("filter") || "all";
      const search = url.searchParams.get("search") || "";
      const sortBy = url.searchParams.get("sortBy") || "order_date";
      const sortDirection = url.searchParams.get("sortDirection") || "desc";
      const limit = parseInt(url.searchParams.get("limit") || "100");
      const offset = parseInt(url.searchParams.get("offset") || "0");

      let query = supabase
        .from("admin_orders")
        .select(`
          *,
          artwork:order_artwork(*),
          design_review:design_reviews(*),
          status_history:order_status_history(*)
        `, { count: "exact" });

      if (search) {
        query = query.or(`order_reference.ilike.%${search}%,customer_name.ilike.%${search}%,customer_email.ilike.%${search}%`);
      }

      switch (filter) {
        case "pending_payment":
          query = query.eq("payment_status", "unpaid");
          break;
        case "needs_my_action":
          query = query
            .eq("payment_status", "paid")
            .not("order_status", "in", "(waiting_for_approval,shipped)");
          break;
        case "waiting_on_customer":
          query = query
            .eq("payment_status", "paid")
            .in("order_status", ["waiting_for_approval"]);
          break;
        case "awaiting_artwork":
          query = query
            .eq("payment_status", "paid")
            .eq("order_status", "order_received");
          break;
        case "in_design_review":
          query = query
            .eq("payment_status", "paid")
            .in("order_status", ["order_received", "mockups_pending"]);
          break;
        case "in_production":
          query = query
            .eq("payment_status", "paid")
            .eq("order_status", "in_production");
          break;
        case "ready_to_ship":
          query = query
            .eq("payment_status", "paid")
            .eq("order_status", "approved");
          break;
        case "at_risk": {
          const fiveDaysAgo = new Date();
          fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
          query = query
            .eq("payment_status", "paid")
            .lt("order_date", fiveDaysAgo.toISOString())
            .neq("order_status", "shipped");
          break;
        }
        case "all":
        default:
          break;
      }

      query = query.order(sortBy, { ascending: sortDirection === "asc" });
      query = query.range(offset, offset + limit - 1);

      const { data: orders, error, count } = await query;

      if (error) throw error;

      const ordersWithUnread = await Promise.all(
        (orders || []).map(async (order: any) => {
          const { count: unreadCount } = await supabase
            .from("order_messages")
            .select("*", { count: "exact", head: true })
            .eq("order_id", order.id)
            .eq("sender_type", "customer")
            .eq("is_read", false);

          return { ...order, unread_message_count: unreadCount || 0 };
        })
      );

      return new Response(
        JSON.stringify({ orders: ordersWithUnread, total: count || 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "PATCH" && orderId) {
      const updates = await req.json();
      
      const allowedFields = ["order_status", "production_status", "notes"];
      const filteredUpdates: Record<string, any> = {};
      
      for (const field of allowedFields) {
        if (updates[field] !== undefined) {
          filteredUpdates[field] = updates[field];
        }
      }

      const { data: order, error } = await supabase
        .from("admin_orders")
        .update(filteredUpdates)
        .eq("id", orderId)
        .select()
        .single();

      if (error) throw error;

      return new Response(
        JSON.stringify(order),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Admin orders error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});