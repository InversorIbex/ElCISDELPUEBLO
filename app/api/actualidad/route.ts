import { getHeadlines } from "@/lib/server/news-feed";
import { newsWindowOpen } from "@/lib/news";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Titulares para refrescar la portada sin recargar. No incluye el texto de la noticia. */
export async function GET() {
  if (!newsWindowOpen()) {
    return Response.json({ open: false, items: [] }, { headers: { "Cache-Control": "public, s-maxage=60" } });
  }
  const items = await getHeadlines();
  return Response.json({ open: true, items }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } });
}
