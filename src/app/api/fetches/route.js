import { NextResponse } from "next/server";
import { getUploadAdminClient, getUploadAuthState, isSameOriginRequest } from "@/lib/upload-admin";

export const dynamic = "force-dynamic";

const reply = (body, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req) {
  if (!getUploadAuthState(req).authenticated) return reply({ error: "Unauthorized" }, 401);
  const db = getUploadAdminClient();
  const log = await db.from("sotarix_fetch_log").select("*").order("id", { ascending: false }).limit(100);
  const blocks = await db.from("sotarix_blocks").select("value").order("created_at", { ascending: false });
  if (log.error || blocks.error) return reply({ error: "Could not load fetches. Did you run the SQL?" }, 503);
  return reply({ fetches: log.data, blocks: blocks.data.map((b) => b.value) });
}

export async function POST(req) {
  if (!getUploadAuthState(req).authenticated) return reply({ error: "Unauthorized" }, 401);
  if (!isSameOriginRequest(req)) return reply({ error: "Not allowed" }, 403);
  const { value, block } = await req.json();
  if (!/^(ip|net):.+/.test(String(value))) return reply({ error: "Bad value" }, 400);
  const table = getUploadAdminClient().from("sotarix_blocks");
  const { error } = block ? await table.upsert({ value }) : await table.delete().eq("value", value);
  return error ? reply({ error: "Could not save." }, 503) : reply({ ok: true });
}

export async function DELETE(req) {
  if (!getUploadAuthState(req).authenticated) return reply({ error: "Unauthorized" }, 401);
  if (!isSameOriginRequest(req)) return reply({ error: "Not allowed" }, 403);
  const { id } = await req.json();
  const { error } = await getUploadAdminClient().from("sotarix_fetch_log").delete().eq("id", Number(id));
  return error ? reply({ error: "Could not delete." }, 503) : reply({ ok: true });
}