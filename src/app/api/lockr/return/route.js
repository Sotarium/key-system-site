import { NextResponse } from "next/server";
import {
  getLockrSessionByStateHash,
  getOrCreateLockrFreeKey,
  hashLockrState,
  hasKeyStoreConfig,
  markLockrSessionCompleted,
} from "@/lib/keys";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MANUAL_REPORT_API = "https://kys.linkvertise.lol/api/v2/ManualReport";

function finishRedirect(locale, outcome, state) {
  const query = new URLSearchParams({ lockr: outcome });
  if (state) query.set("state", state);
  const location = `/${encodeURIComponent(locale || "en")}/booster/?${query.toString()}`;
  return new Response(null, {
    status: 303,
    headers: {
      Location: location,
      "Cache-Control": "no-store, max-age=0",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function isCleanReport(value) {
  return value !== null
    && typeof value === "object"
    && !Array.isArray(value)
    && Object.keys(value).length === 0;
}

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const state = params.get("state") || "";
  const reportToken = params.get("RS_EvaluationDT") || "";
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(state) || !hasKeyStoreConfig()) {
    return finishRedirect("en", "failed");
  }

  try {
    const session = await getLockrSessionByStateHash(hashLockrState(state));
    if (!session) return finishRedirect("en", "failed");
    const locale = session.locale || "en";

    if (session.status === "completed") return finishRedirect(locale, "success", state);
    const expiry = Date.parse(session.expires_at || "");
    if (session.status !== "pending" || !session.link_id || !Number.isFinite(expiry) || Date.now() >= expiry || !reportToken) {
      return finishRedirect(locale, "failed");
    }

    const reportUrl = new URL(MANUAL_REPORT_API);
    reportUrl.searchParams.set("tk", reportToken);
    const response = await fetch(reportUrl, {
      method: "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return finishRedirect(locale, "failed");

    let report;
    try { report = await response.json(); } catch { report = null; }
    if (report?.success !== true || report.TaskID !== session.link_id || !isCleanReport(report.FinalReport)) {
      return finishRedirect(locale, "failed");
    }

    await getOrCreateLockrFreeKey(session);
    await markLockrSessionCompleted(session.id);
    return finishRedirect(locale, "success", state);
  } catch {
    return finishRedirect("en", "failed");
  }
}
