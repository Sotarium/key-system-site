import { getUploadAdminClient } from "@/lib/upload-admin";

const HOSTING = /amazon|google cloud|google llc|microsoft|ovh|hetzner|digitalocean|oracle|contabo|linode|akamai|vultr|choopa|m247|datacamp|leaseweb|host|server|data ?cent|cloud/i;

async function networkOf(db, ip) {
  const { data } = await db.from("sotarix_fetch_log").select("network").eq("ip", ip).neq("network", "").limit(1);
  if (data?.[0]) return data[0].network;
  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(1500), cache: "no-store" });
    const info = await res.json();
    return String(info.connection?.org || info.connection?.isp || "").slice(0, 100);
  } catch {
    return "";
  }
}

function typeOf(ua, network) {
  if (/discord|bot|crawl|spider/i.test(ua)) return "Bot";
  if (/curl|wget|python|axios|node|go-http|okhttp|java|postman|powershell/i.test(ua)) return "Download tool";
  if (HOSTING.test(network)) return "Server dumper";
  if (/roblox/i.test(ua)) return "Roblox";
  if (/mozilla/i.test(ua)) return "Browser";
  return "Unknown fetcher";
}

// Logs every attempt and says whether it may have the script
export async function guardFetch(req, slug) {
  const ua = (req.headers.get("user-agent") || "").slice(0, 300);
  const ip = (req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim().slice(0, 64);
  try {
    const db = getUploadAdminClient();
    const network = await networkOf(db, ip);
    const kind = typeOf(ua, network);
    const { data: blocks } = await db.from("sotarix_blocks").select("value").in("value", [`ip:${ip}`, `net:${network}`]);
    if (kind === "Server dumper" && network) await db.from("sotarix_blocks").upsert({ value: `net:${network}` });
    const allowed = kind === "Roblox" && !blocks?.length;
    await db.from("sotarix_fetch_log").insert({ ip, network, slug: String(slug).slice(0, 64), user_agent: ua + " || HEADERS: " + [...req.headers.keys()].filter((h) => !/^(x-|forwarded|host$)/.test(h)).join(", "), kind, allowed });
    return allowed;
  } catch {
    return /roblox/i.test(ua);
  }
}

export const decoy = () =>
  new Response('print("Sotarix Was Here")', { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
