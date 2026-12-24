import { NextResponse } from "next/server";
import { validateKey } from "@/lib/keys";
import { getUploadAdminClient, getUploadAuthState } from "@/lib/upload-admin";

export const dynamic = "force-dynamic";

const TABLE = "sotarix_presence";
const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const text = (v, max) => String(v || "").slice(0, max);

// The script calls this about every 45 seconds while it runs
export async function POST(req) {
  try {
    const body = await req.json();
    const userId = Number(body.userId);
    const placeId = Number(body.placeId);
    const key = text(body.key, 128).trim();
    if (!key || !Number.isSafeInteger(userId) || !Number.isSafeInteger(placeId)) return reply({ ok: false }, 400);
    if (body.offline === true) { await getUploadAdminClient().from(TABLE).delete().eq("license_key", key).eq("user_id", userId); return reply({ ok: true }); }
    const license = await validateKey(key);
    if (!license.valid) return reply({ ok: false }, 403);
    await getUploadAdminClient().from(TABLE).delete().eq("license_key", key).lt("last_seen", new Date(Date.now() - 40000).toISOString());
    const { error } = await getUploadAdminClient().from(TABLE).upsert({
      license_key: key,
      user_id: userId,
      place_id: placeId,
      username: text(body.username, 40),
      executor: text(body.executor, 40) || "Unknown",
      game: text(body.game, 100) || "Unknown",
      key_expires_at: license.timeLeftSeconds < 0 ? null : new Date(Date.now() + license.timeLeftSeconds * 1000).toISOString(),
      last_seen: new Date().toISOString(),
    });
    if (error) throw error;
    return reply({ ok: true });
  } catch {
    return reply({ ok: false }, 503);
  }
}

async function thumbnails(path, param, ids) {
  try {
    const url = `https://thumbnails.roblox.com/v1/${path}?${param}=${[...new Set(ids)].join(",")}&size=150x150&format=Png`;
    const { data } = await (await fetch(url, { cache: "no-store" })).json();
    return Object.fromEntries(data.map((d) => [d.targetId, d.imageUrl]));
  } catch {
    return {};
  }
}

// Admin only: everyone seen in the last 2 minutes
export async function GET(req) {
  if (!getUploadAuthState(req).authenticated) return reply({ error: "Unauthorized" }, 401);
  try {
    const since = new Date(Date.now() - 40000).toISOString();
    const { data, error } = await getUploadAdminClient()
      .from(TABLE)
      .select("user_id,place_id,username,executor,game,key_expires_at,started_at")
      .gte("last_seen", since)
      .order("last_seen", { ascending: false })
      .limit(100);
    if (error) throw error;
    const avatars = data.length ? await thumbnails("users/avatar-headshot", "userIds", data.map((r) => r.user_id)) : {};
    const icons = data.length ? await thumbnails("places/gameicons", "placeIds", data.map((r) => r.place_id)) : {};
    return reply({
      players: data.map((r) => ({
        userId: r.user_id, startedAt: r.started_at,
        username: r.username,
        executor: r.executor,
        game: r.game,
        keyExpiresAt: r.key_expires_at || "Lifetime",
        avatarUrl: avatars[r.user_id],
        gameIconUrl: icons[r.place_id],
      })),
    });
  } catch {
    return reply({ error: "Could not load players." }, 503);
  }
}