import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, DELETE, OPTIONS",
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
    if (req.method !== "POST" && req.method !== "DELETE") {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { orderIds } = await req.json();

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return new Response(
        JSON.stringify({ error: "orderIds array is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const results = {
      deleted: [] as string[],
      failed: [] as { id: string; error: string }[],
    };

    for (const orderId of orderIds) {
      try {
        const { error: artworkError } = await supabase
          .from("order_artwork")
          .delete()
          .eq("order_id", orderId);

        if (artworkError) {
          console.error(`Failed to delete artwork for order ${orderId}:`, artworkError);
        }

        const { error: historyError } = await supabase
          .from("order_status_history")
          .delete()
          .eq("order_id", orderId);

        if (historyError) {
          console.error(`Failed to delete status history for order ${orderId}:`, historyError);
        }

        const { error: reviewError } = await supabase
          .from("design_reviews")
          .delete()
          .eq("order_id", orderId);

        if (reviewError) {
          console.error(`Failed to delete design reviews for order ${orderId}:`, reviewError);
        }

        const { error: messagesError } = await supabase
          .from("order_messages")
          .delete()
          .eq("order_id", orderId);

        if (messagesError) {
          console.error(`Failed to delete messages for order ${orderId}:`, messagesError);
        }

        const { error: orderError } = await supabase
          .from("admin_orders")
          .delete()
          .eq("id", orderId);

        if (orderError) {
          throw orderError;
        }

        results.deleted.push(orderId);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        results.failed.push({ id: orderId, error: message });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        deletedCount: results.deleted.length,
        failedCount: results.failed.length,
        deleted: results.deleted,
        failed: results.failed,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Admin delete orders error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});