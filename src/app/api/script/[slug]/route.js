import { fetchPublishedScript } from "@/lib/public-script";

export async function GET(req, { params }) {
  if (!/roblox/i.test(req.headers.get("user-agent") || "")) return new Response("print(\"Sotarix Was Here\")", { status: 200, headers: { \"Content-Type\": \"text/plain; charset=utf-8\" } });
  const { slug } = await params;
  const key = new URL(req.url).searchParams.get("key");
  if (!key) return new Response("print(\"Sotarix Was Here\")", { status: 200, headers: { \"Content-Type\": \"text/plain; charset=utf-8\" } });
  const { validateKey } = await import("@/lib/keys");
  const license = await validateKey(key).catch(() => null);
  if (!license || !license.valid) return new Response("print(\"Sotarix Was Here\")", { status: 200, headers: { \"Content-Type\": \"text/plain; charset=utf-8\" } });
  const build = await fetchPublishedScript(slug, req);
  if (!build) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(build.payload, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Sotarix-Build": String(build.version),
      "X-Content-Type-Options": "nosniff",
    },
  });
}
