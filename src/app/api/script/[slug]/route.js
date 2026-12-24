import { decoy, guardFetch } from "@/lib/fetch-guard";
import { fetchPublishedScript } from "@/lib/public-script";

export async function GET(req, { params }) {
  const { slug } = await params;
  if (!(await guardFetch(req, slug))) return decoy();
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