import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/**
 * Páginas con contenido propio. Sin rutas de API ni fichas municipales mínimas.
 * Solo las páginas que cambian en directo llevan la hora actual; el resto, la
 * fecha real de su última revisión (Google ignora un lastModified que siempre es «ahora»).
 */
const REVIEWED = new Date("2026-11-28T12:00:00+01:00");
const PLAZA = new Date("2026-11-30T18:00:00+01:00");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  type Freq = "hourly" | "daily" | "weekly";
  const page = (path: string, priority: number, changeFrequency: Freq = "weekly", opts: { live?: boolean; reviewed?: Date; images?: string[] } = {}) => ({
    url: SITE_URL + path,
    lastModified: opts.live ? now : (opts.reviewed ?? REVIEWED),
    changeFrequency,
    priority,
    ...(opts.images ? { images: opts.images.map((i) => SITE_URL + i) } : {}),
  });
  return [
    page("/", 1, "hourly", { live: true, images: ["/opengraph-image"] }),
    page("/quejas", 1, "hourly", { reviewed: PLAZA }),
    page("/gobierno", 1, "daily", { reviewed: PLAZA }),
    ...["/privacidad", "/ayuda", "/contacto", "/aviso-legal"].map((p) => page(p, 0.3)),
  ];
}
