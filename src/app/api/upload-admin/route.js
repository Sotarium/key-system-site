import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import {
  getUploadAdminClient,
  getUploadAuthState,
  isSameOriginRequest,
} from "@/lib/upload-admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ADMIN_EMAIL = "thebancantstop@gmail.com";
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const SCRIPT_FIELDS = "id,slug,name,enabled,current_build_id,created_at,updated_at";

function json(body, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function authorizationFailure(request, mutation = false) {
  const auth = getUploadAuthState(request);
  if (!auth.configured) return json({ ok: false, error: "Upload authentication is not configured." }, 503);
  if (!auth.authenticated) return json({ ok: false, error: "Authentication required." }, 401);
  if (mutation && !isSameOriginRequest(request)) return json({ ok: false, error: "Request origin is not allowed." }, 403);
  return null;
}

function logDbError(action, error) {
  console.error("[Upload admin] Database/storage request failed", {
    action,
    code: typeof error?.code === "string" ? error.code.slice(0, 80) : null,
  });
}

async function recordAudit(admin, eventType, scriptId, metadata = {}) {
  const { error } = await admin.from("sotarix_audit_events").insert({
    event_type: eventType,
    script_id: scriptId,
    actor_email: ADMIN_EMAIL,
    metadata,
  });
  if (error) logDbError(`audit:${eventType}`, error);
}

export async function GET(request) {
  const denied = authorizationFailure(request);
  if (denied) return denied;

  try {
    const { data, error } = await getUploadAdminClient()
      .from("sotarix_scripts")
      .select(SCRIPT_FIELDS)
      .order("updated_at", { ascending: false });
    if (error) {
      logDbError("list", error);
      return json({ ok: false, error: "Script storage is not available on the server." }, 503);
    }
    return json({ ok: true, scripts: data || [] });
  } catch (error) {
    logDbError("list", error);
    return json({ ok: false, error: "Script storage is not configured on the server." }, 503);
  }
}

export async function POST(request) {
  const denied = authorizationFailure(request, true);
  if (denied) return denied;

  let uploadedPath = "";
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file.arrayBuffer !== "function" || typeof file.name !== "string") {
      return json({ ok: false, error: "Choose a .lua or .luau file first." }, 400);
    }
    if (!/\.(lua|luau)$/i.test(file.name)) {
      return json({ ok: false, error: "Only .lua and .luau files are accepted." }, 400);
    }
    if (Number(file.size) > MAX_UPLOAD_BYTES) {
      return json({ ok: false, error: "The script file must be 4 MB or smaller." }, 413);
    }

    const rawName = String(form.get("name") || "").trim().slice(0, 100);
    const rawSlug = String(form.get("slug") || rawName).toLowerCase().trim();
    const slug = rawSlug
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    if (!slug) return json({ ok: false, error: "Enter a script name or slug." }, 400);

    const bytes = Buffer.from(await file.arrayBuffer());
    const source = bytes.toString("utf8");
    if (source.includes("\u0000")) {
      return json({ ok: false, error: "The selected file is not valid Lua text." }, 400);
    }

    const admin = getUploadAdminClient();
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    uploadedPath = `sources/${randomUUID()}-${safeFileName}`;
    const { error: storageError } = await admin.storage
      .from("sotarix-scripts")
      .upload(uploadedPath, bytes, {
        upsert: false,
        contentType: "text/plain",
        cacheControl: "0",
      });
    if (storageError) {
      logDbError("storage-upload", storageError);
      return json({ ok: false, error: "Private script storage is not ready." }, 503);
    }

    const { data: existing, error: existingError } = await admin
      .from("sotarix_scripts")
      .select("id,slug,name,enabled,current_build_id")
      .eq("slug", slug)
      .maybeSingle();
    if (existingError) {
      logDbError("find-script", existingError);
      return json({ ok: false, error: "Could not read script records." }, 503);
    }

    let script = existing;
    if (!script) {
      const { data, error } = await admin
        .from("sotarix_scripts")
        .insert({ slug, name: rawName || slug })
        .select("id,slug,name,enabled,current_build_id")
        .single();
      if (error) {
        logDbError("create-script", error);
        return json({ ok: false, error: "Could not create the script record." }, 503);
      }
      script = data;
    }

    const { data: previous, error: previousError } = await admin
      .from("sotarix_builds")
      .select("version")
      .eq("script_id", script.id)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (previousError) {
      logDbError("read-version", previousError);
      return json({ ok: false, error: "Could not read the existing build version." }, 503);
    }

    const version = Number(previous?.version || 0) + 1;
    const { data: build, error: buildError } = await admin
      .from("sotarix_builds")
      .insert({
        script_id: script.id,
        version,
        source_path: uploadedPath,
        payload: source,
        checksum: `${file.size}:${file.lastModified || 0}`,
        published: false,
      })
      .select("id,version")
      .single();
    if (buildError) {
      logDbError("create-build", buildError);
      return json({ ok: false, error: "Could not save the new script build." }, 503);
    }

    await recordAudit(admin, "upload", script.id, {
      build_id: build.id,
      version,
      source_name: safeFileName,
    });

    return json({ ok: true, script: { ...script, ...{ slug } }, version: build.version });
  } catch (error) {
    logDbError("upload", error);
    return json({ ok: false, error: "The upload could not be completed." }, 500);
  }
}

export async function DELETE(request) {
  const denied = authorizationFailure(request, true);
  if (denied) return denied;

  try {
    const { scriptId } = await request.json();
    if (!/^[0-9a-f-]{36}$/i.test(String(scriptId))) return json({ ok: false, error: "Invalid script selection." }, 400);
    const admin = getUploadAdminClient();
    const check = ({ data, error }) => { if (error) throw error; return data; };

    const builds = check(await admin.from("sotarix_builds").select("source_path").eq("script_id", scriptId));
    check(await admin.from("sotarix_audit_events").update({ script_id: null }).eq("script_id", scriptId));
    check(await admin.from("sotarix_scripts").update({ enabled: false, current_build_id: null }).eq("id", scriptId));
    check(await admin.from("sotarix_builds").delete().eq("script_id", scriptId));
    check(await admin.from("sotarix_scripts").delete().eq("id", scriptId));
    if (builds.length) check(await admin.storage.from("sotarix-scripts").remove(builds.map((b) => b.source_path)));
    return json({ ok: true });
  } catch (error) {
    logDbError("delete", error);
    return json({ ok: false, error: "Could not delete the script." }, 503);
  }
}

export async function PATCH(request) {
  const denied = authorizationFailure(request, true);
  if (denied) return denied;

  let body = {};
  try {
    body = await request.json();
  } catch {}

  const action = String(body?.action || "");
  const scriptId = String(body?.scriptId || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(scriptId)) {
    return json({ ok: false, error: "Invalid script selection." }, 400);
  }
  if (!['publish', 'unpublish'].includes(action)) {
    return json({ ok: false, error: "Unsupported script action." }, 400);
  }

  try {
    const admin = getUploadAdminClient();
    const { data: script, error: scriptError } = await admin
      .from("sotarix_scripts")
      .select("id,slug,name,enabled,current_build_id")
      .eq("id", scriptId)
      .maybeSingle();
    if (scriptError) {
      logDbError("find-script", scriptError);
      return json({ ok: false, error: "Could not read the script record." }, 503);
    }
    if (!script) return json({ ok: false, error: "Script not found." }, 404);

    if (action === "publish") {
      const { data: build, error: buildError } = await admin
        .from("sotarix_builds")
        .select("id,version")
        .eq("script_id", script.id)
        .order("version", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (buildError) {
        logDbError("latest-build", buildError);
        return json({ ok: false, error: "Could not read the latest build." }, 503);
      }
      if (!build) return json({ ok: false, error: "Upload a build before publishing." }, 409);

      const { error: publishError } = await admin
        .from("sotarix_builds")
        .update({ published: true })
        .eq("id", build.id);
      if (publishError) {
        logDbError("publish-build", publishError);
        return json({ ok: false, error: "Could not publish the latest build." }, 503);
      }
      const { data: updated, error: updateError } = await admin
        .from("sotarix_scripts")
        .update({ current_build_id: build.id, enabled: true, updated_at: new Date().toISOString() })
        .eq("id", script.id)
        .select(SCRIPT_FIELDS)
        .single();
      if (updateError) {
        logDbError("publish-script", updateError);
        return json({ ok: false, error: "Could not enable the script." }, 503);
      }

      await recordAudit(admin, "publish", script.id, { build_id: build.id, version: build.version });
      return json({ ok: true, script: updated });
    }

    const { data: updated, error: updateError } = await admin
      .from("sotarix_scripts")
      .update({ enabled: false, updated_at: new Date().toISOString() })
      .eq("id", script.id)
      .select(SCRIPT_FIELDS)
      .single();
    if (updateError) {
      logDbError("unpublish-script", updateError);
      return json({ ok: false, error: "Could not disable the script." }, 503);
    }

    await recordAudit(admin, "unpublish", script.id);
    return json({ ok: true, script: updated });
  } catch (error) {
    logDbError(action, error);
    return json({ ok: false, error: "Script administration is not configured on the server." }, 503);
  }
}
