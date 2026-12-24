import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getLang } from "@/lib/i18n";
import {
  attachLockrLink,
  countRecentLockrSessions,
  createLockrSession,
  hashLockrState,
  hasKeyStoreConfig,
} from "@/lib/keys";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BYPASS_API = "https://kys.linkvertise.lol/api/v3/links";
const BYPASS_LINK_ORIGIN = "https://kys.linkvertise.lol";
const RATE_WINDOW_MS = 10 * 60 * 1000;
const LINK_LIFETIME_MS = 30 * 60 * 1000;

function getSiteUrl() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "https://sotarix.vercel.app";
  const url = new URL(raw);
  const localHttp = url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  if (url.protocol !== "https:" && !localHttp) throw new Error("Invalid site URL configuration.");
  return url;
}

function requestIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim();
  return ip || null;
}

function sameSiteOrigin(request, siteUrl) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    if (originUrl.origin === siteUrl.origin) return true;
    return process.env.NODE_ENV !== "production"
      && ["localhost", "127.0.0.1"].includes(originUrl.hostname);
  } catch {
    return false;
  }
}

export async function POST(request) {
  const bypassApiKey = process.env.BYPASS_API_KEY;
  const lockrApiKey = process.env.LOCKR_API_KEY;
  if (!bypassApiKey || !lockrApiKey) {
    return NextResponse.json({ ok: false, error: "Lockr is not configured on this site yet." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!hasKeyStoreConfig()) {
    return NextResponse.json({ ok: false, error: "Free-key storage is not configured on this site." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  let siteUrl;
  try {
    siteUrl = getSiteUrl();
  } catch {
    return NextResponse.json({ ok: false, error: "The site return URL is not configured correctly." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (!sameSiteOrigin(request, siteUrl)) {
    return NextResponse.json({ ok: false, error: "Request origin is not allowed." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const locale = getLang(body?.lang);
  const ip = requestIp(request);
  const ipHash = ip ? hashLockrState(ip) : null;
  const now = Date.now();

  let phase = "rate_limit";
  try {
    if (ipHash) {
      const recentCount = await countRecentLockrSessions(ipHash, new Date(now - RATE_WINDOW_MS).toISOString());
      if (recentCount >= 5) {
        return NextResponse.json({ ok: false, error: "Too many Lockr attempts. Please wait a few minutes and try again." }, {
          status: 429,
          headers: { "Cache-Control": "no-store", "Retry-After": "600" },
        });
      }
    }

    const state = crypto.randomBytes(32).toString("base64url");
    const stateHash = hashLockrState(state);
    const initialExpiry = new Date(now + LINK_LIFETIME_MS).toISOString();
    const returnUrl = new URL("/api/lockr/return/", siteUrl);
    returnUrl.searchParams.set("state", state);
    phase = "create_session";
    await createLockrSession({
      stateHash,
      locale,
      requestIpHash: ipHash,
      expiresAt: initialExpiry,
    });

    const payload = {
      destination_url: returnUrl.toString(),
      monetization: {
        provider: "lockr",
        provider_key: lockrApiKey,
      },
      gateway: {
        ads_script_url: null,
        rs_invisible: true,
        captcha: true,
        block_vpn: true,
        block_incognito: true,
        extra_tasks: [],
      },
      protection: {
        referer_check: true,
        min_completion_seconds: 10,
        detect_userscripts: true,
        detect_unicode_userscripts: true,
        honeypot: true,
        bypass_presets: ["bypass.vip", "bypass.city", "trw-api"],
        vm: { enabled: true, level: "medium" },
      },
      on_detection: "report",
    };

    phase = "bypass_api";
    const response = await fetch(BYPASS_API, {
      method: "POST",
      headers: { "c-api-key": bypassApiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    let result;
    try { result = await response.json(); } catch { result = null; }
    if (!response.ok || result?.success !== true || typeof result.id !== "string" || typeof result.link !== "string") {
      return NextResponse.json({ ok: false, error: "Link " + response.status + ": " + JSON.stringify(result?.error || result?.message || result).split(lockrApiKey).join("***").split(bypassApiKey).join("***").slice(0, 200) }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }

    let linkUrl;
    try { linkUrl = new URL(result.link); } catch { linkUrl = null; }
    const linkIdFromPath = linkUrl?.pathname.split("/").at(-1);
    if (!linkUrl || linkUrl.origin !== BYPASS_LINK_ORIGIN || !/^\/DTOM\/[a-f0-9-]+$/i.test(linkUrl.pathname) || linkIdFromPath !== result.id) {
      return NextResponse.json({ ok: false, error: "The Lockr service returned an invalid link." }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }

    const expiresAtSeconds = Number(result.expires_at);
    const expiresAt = Number.isFinite(expiresAtSeconds) && expiresAtSeconds > Math.floor(now / 1000)
      ? new Date(expiresAtSeconds * 1000).toISOString()
      : initialExpiry;
    phase = "attach_link";
    await attachLockrLink(stateHash, result.id, expiresAt);

    return NextResponse.json({ ok: true, url: linkUrl.toString() }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("[Lockr] Start flow failed", {
      phase,
      name: error instanceof Error ? error.name : typeof error,
      code: error && typeof error === "object" ? error.code || null : null,
      causeCode: error && typeof error === "object" && error.cause && typeof error.cause === "object"
        ? error.cause.code || null
        : null,
      message: error instanceof Error ? error.message.slice(0, 180) : null,
      supabaseCode: error && typeof error === "object" ? error.supabaseCode || null : null,
      supabaseMessage: error && typeof error === "object" ? error.supabaseMessage || null : null,
    });
    return NextResponse.json({ ok: false, error: "Could not start the Lockr flow. Please try again later." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
