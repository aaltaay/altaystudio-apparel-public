import { createClient } from "npm:@supabase/supabase-js@2";

export const ADMIN_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey, X-Admin-Secret",
};

function unauthorized(): Response {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { ...ADMIN_CORS_HEADERS, "Content-Type": "application/json" },
  });
}

/**
 * Require admin access via shared secret header or Supabase JWT with admin claim.
 * Rejects anonymous (anon-key-only) callers.
 */
export async function requireAdminAuth(req: Request): Promise<Response | null> {
  const secret = Deno.env.get("ADMIN_API_SECRET") ?? "";
  const providedSecret = req.headers.get("x-admin-secret") ?? "";

  if (secret && providedSecret && providedSecret === secret) {
    return null;
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) {
    return unauthorized();
  }

  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (anonKey && token === anonKey) {
    return unauthorized();
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const userClient = createClient(supabaseUrl, anonKey || serviceKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data, error } = await userClient.auth.getUser(token);
  if (error || !data?.user) {
    return unauthorized();
  }

  const meta = data.user.app_metadata ?? {};
  const isAdmin = meta.admin === true || meta.role === "admin";
  if (!isAdmin) {
    return unauthorized();
  }

  return null;
}

/**
 * Block dev-only endpoints in production unless ADMIN_API_SECRET auth succeeds.
 */
export async function requireDevEndpointAuth(req: Request): Promise<Response | null> {
  const authError = await requireAdminAuth(req);
  if (!authError) {
    return null;
  }

  const isProduction = Deno.env.get("DENO_ENV") === "production" ||
    Boolean(Deno.env.get("DENO_DEPLOYMENT_ID"));
  if (isProduction) {
    return new Response(
      JSON.stringify({ error: "Dev endpoint disabled in production" }),
      {
        status: 403,
        headers: { ...ADMIN_CORS_HEADERS, "Content-Type": "application/json" },
      },
    );
  }

  return authError;
}
