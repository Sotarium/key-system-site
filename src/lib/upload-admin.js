import "server-only";

import { createClient } from "@supabase/supabase-js";
import { COOKIE_NAME, getTotpSecret, verifySessionToken } from "@/lib/totp";

const DEFAULT_SUPABASE_URL = "https://yftzbdlfbsincnotmsqv.supabase.co";
let client;

export function getUploadAuthState(request) {
  const secret = getTotpSecret();
  if (!secret) return { configured: false, authenticated: false };
  const token = request.cookies.get(COOKIE_NAME)?.value || "";
  return { configured: true, authenticated: verifySessionToken(token, secret) };
}

export function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function getUploadAdminClient() {
  const url = String(
    process.env.SUPABASE_URL ||
      process.env.NEXT_PUBLIC_SUPABASE_URL ||
      DEFAULT_SUPABASE_URL
  ).replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) {
    const error = new Error("Server-side database access is not configured.");
    error.code = "UPLOAD_ADMIN_NOT_CONFIGURED";
    throw error;
  }

  if (!client) {
    client = createClient(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}
