import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const SITE_URL = "http://localhost:5173";

const staticRoutes = [
  "",
  "/order",
  "/gift",
  "/store",
  "/size-guide",
  "/size-guide/short-sleeve",
  "/size-guide/long-sleeve",
  "/size-guide/hoodie",
  "/returns",
  "/secure-payment",
  "/privacy",
  "/terms",
  "/contact",
  "/customer-confidence",
  "/our-customers",
  "/city-of-oaks-classic",
];

serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const urls: string[] = [...staticRoutes.map((route) => `${SITE_URL}${route}`)];

    // Fetch active general products
    const { data: generalProducts } = await supabase
      .from("store_products")
      .select("slug, updated_at")
      .eq("is_active", true)
      .is("store_id", null);

    if (generalProducts) {
      for (const product of generalProducts) {
        urls.push(`${SITE_URL}/store/${product.slug}`);
      }
    }

    // Fetch active partner stores
    const { data: partnerStores } = await supabase
      .from("stores")
      .select("id, slug, updated_at")
      .eq("is_active", true);

    if (partnerStores) {
      for (const store of partnerStores) {
        urls.push(`${SITE_URL}/${store.slug}`);

        // Fetch products for this store
        const { data: storeProducts } = await supabase
          .from("store_products")
          .select("slug, updated_at")
          .eq("is_active", true)
          .eq("store_id", store.id);

        if (storeProducts) {
          for (const product of storeProducts) {
            urls.push(`${SITE_URL}/${store.slug}/${product.slug}`);
          }
        }
      }
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${url}</loc>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml",
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (error: any) {
    console.error("Sitemap generation error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
});
