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
  const location = `/${encodeURIComponent(locale || "en")}/free/?${query.toString()}`;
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

function fail(locale, reason, details) {
  console.warn("[Lockr] Return rejected:", reason, details || "");
  return finishRedirect(locale, "failed", reason + (details ? " " + JSON.stringify(details) : ""));
}

export async function GET(request) {
  // The gateway may append "?RS_EvaluationDT=" even though the URL already has "?state=".
  const params = new URLSearchParams(new URL(request.url).search.slice(1).replace(/\?/g, "&"));
  const state = params.get("state") || "";
  const reportToken = params.get("RS_EvaluationDT") || "";
  if (!/^[A-Za-z0-9_-]{40,50}$/.test(state) || !hasKeyStoreConfig()) {
    return fail("en", "bad_state_or_config");
  }

  try {
    const session = await getLockrSessionByStateHash(hashLockrState(state));
    if (!session) return fail("en", "unknown_or_used_state");
    const locale = session.locale || "en";

    if (session.status !== "pending") return fail(locale, "link_already_used");
    const expiry = Date.parse(session.expires_at || "");
    if (!session.link_id || !Number.isFinite(expiry) || Date.now() >= expiry || !reportToken) {
      return fail(locale, !reportToken ? "no_report_token" : "expired_or_no_link");
    }

    const reportUrl = new URL(MANUAL_REPORT_API);
    reportUrl.searchParams.set("tk", reportToken);
    const response = await fetch(reportUrl, {
      method: "GET",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return fail(locale, "report_http_" + response.status);

    let report;
    try { report = await response.json(); } catch { report = null; }
    if (report?.success !== true || report.TaskID !== session.link_id || !isCleanReport(Array.isArray(report.FinalReport) && report.FinalReport.length === 0 ? {} : report.FinalReport)) {
      return fail(locale, "report_refused", {
        success: report?.success,
        sameTask: report?.TaskID === session.link_id, fields: Object.keys(report || {}), finalReport: JSON.stringify(report?.FinalReport), message: String(report?.error?.message || report?.error || report?.message || "").slice(0, 80), tokenLength: reportToken.length, tokenHasSpace: reportToken.includes(" "),
        detections: Object.keys(report?.FinalReport || {}),
      });
    }

    await getOrCreateLockrFreeKey(session);
    await markLockrSessionCompleted(session.id);
    return finishRedirect(locale, "success", state);
  } catch (error) {
    return fail("en", "server_error", error?.supabaseMessage || error?.message);
  }
}
