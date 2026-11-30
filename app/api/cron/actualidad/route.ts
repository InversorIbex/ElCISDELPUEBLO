import { revalidateTag } from "next/cache";
import { cronAuthorized } from "@/lib/server/cron-auth";
import { getHeadlines } from "@/lib/server/news-feed";
import { newsWindowOpen } from "@/lib/news";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Ya no hay cron. Después de las 20:00 no vuelve a pedir el canal. */
export async function GET(req: Request) {
  if (!cronAuthorized(req.headers.get("authorization"))) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  if (!newsWindowOpen()) return Response.json({ skipped: "closed" }, { headers: { "Cache-Control": "no-store" } });
  revalidateTag("actualidad", { expire: 0 });
  const items = await getHeadlines();
  return Response.json({ ok: true, count: items.length }, { headers: { "Cache-Control": "no-store" } });
}
