import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { requireAdminAuth } from "../_shared/admin-auth.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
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
      const { data: orders, error } = await supabase
        .from("admin_orders")
        .select(`
          *,
          artwork:order_artwork(*),
          design_review:design_reviews(*)
        `)
        .in("order_status", [
          "order_received",
          "mockups_pending",
          "waiting_for_approval"
        ])
        .order("order_date", { ascending: true });

      if (error) throw error;

      return new Response(
        JSON.stringify({ orders: orders || [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "PATCH" && orderId) {
      const updates = await req.json();

      const { data: existingReview } = await supabase
        .from("design_reviews")
        .select("id")
        .eq("order_id", orderId)
        .maybeSingle();

      let review;
      if (existingReview) {
        const { data, error } = await supabase
          .from("design_reviews")
          .update({
            ...updates,
            reviewed_at: new Date().toISOString(),
          })
          .eq("order_id", orderId)
          .select()
          .single();

        if (error) throw error;
        review = data;
      } else {
        const { data, error } = await supabase
          .from("design_reviews")
          .insert({
            order_id: orderId,
            ...updates,
            reviewed_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) throw error;
        review = data;
      }

      if (updates.file_quality === "good" || updates.mockups_shared) {
        const { data: order } = await supabase
          .from("admin_orders")
          .select("order_status")
          .eq("id", orderId)
          .single();

        if (order?.order_status === "order_received") {
          await supabase
            .from("admin_orders")
            .update({ order_status: "mockups_pending" })
            .eq("id", orderId);
        }
      }

      if (updates.customer_contacted && !updates.last_contact_date) {
        await supabase
          .from("design_reviews")
          .update({ last_contact_date: new Date().toISOString() })
          .eq("order_id", orderId);
      }

      return new Response(
        JSON.stringify(review),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Admin design reviews error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});