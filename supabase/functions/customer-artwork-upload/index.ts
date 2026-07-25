import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
  "image/tiff",
  "application/illustrator",
  "application/postscript",
];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method === "POST") {
      const contentType = req.headers.get("content-type") || "";

      if (!contentType.includes("multipart/form-data")) {
        return new Response(
          JSON.stringify({ error: "Content-Type must be multipart/form-data" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const formData = await req.formData();
      const orderReference = formData.get("orderReference") as string;
      const placement = formData.get("placement") as string;
      const file = formData.get("file") as File;

      if (!orderReference) {
        return new Response(
          JSON.stringify({ error: "Order reference is required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      if (!placement) {
        return new Response(
          JSON.stringify({ error: "Placement is required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      if (!file || file.size === 0) {
        return new Response(JSON.stringify({ error: "File is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (file.size > MAX_FILE_SIZE) {
        return new Response(
          JSON.stringify({
            error: `File size exceeds limit of ${MAX_FILE_SIZE / 1024 / 1024}MB`,
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      if (!ALLOWED_TYPES.includes(file.type)) {
        return new Response(
          JSON.stringify({
            error: "Invalid file type. Allowed: PNG, JPG, GIF, WebP, SVG, PDF, TIFF, AI, EPS",
          }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: order } = await supabase
        .from("admin_orders")
        .select("id, order_status")
        .eq("order_reference", orderReference.toUpperCase())
        .maybeSingle();

      if (!order) {
        return new Response(JSON.stringify({ error: "Order not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const timestamp = Date.now();
      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
      const storagePath = `customer-uploads/${orderReference.toUpperCase()}/${placement}_${timestamp}_${safeName}`;

      const arrayBuffer = await file.arrayBuffer();
      const { error: uploadError } = await supabase.storage
        .from("artwork")
        .upload(storagePath, arrayBuffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        return new Response(
          JSON.stringify({ error: "Failed to upload file to storage" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: artworkRecord, error: insertError } = await supabase
        .from("order_artwork")
        .insert({
          order_id: order.id,
          file_name: file.name,
          file_type: "customer_upload",
          storage_path: storagePath,
          placement: placement,
        })
        .select()
        .single();

      if (insertError) {
        console.error("Database insert error:", insertError);
        await supabase.storage.from("artwork").remove([storagePath]);
        return new Response(
          JSON.stringify({ error: "Failed to save artwork record" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: signedUrlData } = await supabase.storage
        .from("artwork")
        .createSignedUrl(storagePath, 3600);

      return new Response(
        JSON.stringify({
          success: true,
          artwork: {
            id: artworkRecord.id,
            file_name: file.name,
            placement: placement,
            url: signedUrlData?.signedUrl || null,
          },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method === "GET") {
      const url = new URL(req.url);
      const orderReference = url.searchParams.get("ref");

      if (!orderReference) {
        return new Response(
          JSON.stringify({ error: "Order reference is required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: order } = await supabase
        .from("admin_orders")
        .select("id")
        .eq("order_reference", orderReference.toUpperCase())
        .maybeSingle();

      if (!order) {
        return new Response(JSON.stringify({ error: "Order not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: artworks, error: selectError } = await supabase
        .from("order_artwork")
        .select("id, file_name, placement, storage_path, uploaded_at")
        .eq("order_id", order.id)
        .eq("file_type", "customer_upload")
        .order("uploaded_at", { ascending: false });

      if (selectError) {
        console.error("Select error:", selectError);
        return new Response(
          JSON.stringify({ error: "Failed to fetch artwork" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const artworksWithUrls = await Promise.all(
        (artworks || []).map(async (artwork) => {
          const { data: signedUrlData } = await supabase.storage
            .from("artwork")
            .createSignedUrl(artwork.storage_path, 3600);

          return {
            id: artwork.id,
            file_name: artwork.file_name,
            placement: artwork.placement,
            uploaded_at: artwork.uploaded_at,
            url: signedUrlData?.signedUrl || null,
          };
        })
      );

      return new Response(JSON.stringify({ artworks: artworksWithUrls }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (req.method === "DELETE") {
      const { artworkId, orderReference } = await req.json();

      if (!artworkId || !orderReference) {
        return new Response(
          JSON.stringify({ error: "artworkId and orderReference are required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: order } = await supabase
        .from("admin_orders")
        .select("id")
        .eq("order_reference", orderReference.toUpperCase())
        .maybeSingle();

      if (!order) {
        return new Response(JSON.stringify({ error: "Order not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: artwork } = await supabase
        .from("order_artwork")
        .select("storage_path")
        .eq("id", artworkId)
        .eq("order_id", order.id)
        .eq("file_type", "customer_upload")
        .maybeSingle();

      if (!artwork) {
        return new Response(JSON.stringify({ error: "Artwork not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase.storage.from("artwork").remove([artwork.storage_path]);

      const { error: deleteError } = await supabase
        .from("order_artwork")
        .delete()
        .eq("id", artworkId);

      if (deleteError) {
        console.error("Delete error:", deleteError);
        return new Response(
          JSON.stringify({ error: "Failed to delete artwork" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    console.error("Customer artwork upload error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
