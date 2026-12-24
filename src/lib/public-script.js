const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "https://yftzbdlfbsincnotmsqv.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function fetchPublishedScript(slug, req) {
  const forwarded = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
  const ip = forwarded.split(",")[0].trim().slice(0, 128);
  const userAgent = req.headers.get("user-agent") || "unknown";
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/sotarix_fetch_published_build`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_slug: String(slug).toLowerCase(), p_ip: ip, p_user_agent: userAgent }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const rows = await response.json();
  return Array.isArray(rows) && rows[0]?.payload ? rows[0] : null;
}
