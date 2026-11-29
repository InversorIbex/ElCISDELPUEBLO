import { cronAuthorized } from "@/lib/server/cron-auth";
import { officialRefreshStatus, refreshOfficialRecuento } from "@/lib/server/official-results";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Cada minuto durante el día, pero solo llama a la web pública del Ministerio
 * entre las 13:00 y las 04:00 peninsulares. No hace falta clave. El público no
 * ve escaños hasta las 21:00.
 */
export async function GET(req: Request) {
  if (!cronAuthorized(req.headers.get("authorization"))) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  await refreshOfficialRecuento();
  return Response.json({ ok: true, ...officialRefreshStatus() }, { headers: { "Cache-Control": "no-store" } });
}
