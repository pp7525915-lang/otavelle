// Supabase Edge Function: username-login
// Deploy with: supabase functions deploy username-login
// Required server-side secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
// The service-role key must never be placed in the Otavelle website.
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!projectUrl || !anonKey || !serviceKey) {
    return json({ error: "Account sign-in is not configured." }, 503);
  }

  try {
    const body = await request.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!/^[a-z0-9_]{3,20}$/.test(username) || password.length < 1 || password.length > 256) {
      return json({ error: "Invalid username or password." }, 400);
    }

    const profileUrl = new URL("/rest/v1/profiles", projectUrl);
    profileUrl.searchParams.set("select", "email");
    profileUrl.searchParams.set("username", "eq." + username);
    profileUrl.searchParams.set("limit", "1");
    const profileResponse = await fetch(profileUrl, {
      headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey },
    });
    if (!profileResponse.ok) return json({ error: "Sign-in is temporarily unavailable." }, 503);
    const profiles = await profileResponse.json();
    const email = profiles?.[0]?.email;
    if (!email) return json({ error: "Username or password is incorrect." }, 401);

    const tokenResponse = await fetch(new URL("/auth/v1/token?grant_type=password", projectUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: anonKey },
      body: JSON.stringify({ email, password }),
    });
    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok) return json({ error: "Username or password is incorrect." }, 401);
    return json(tokenData, 200);
  } catch {
    return json({ error: "Invalid sign-in request." }, 400);
  }
});
