import { NEWS_SOURCES, newsWindowOpen, parseRss, selectHeadlines, type Headline } from "../news.ts";

/** Titulares del RSS público de Europa Press. Caché de 5 minutos. Sin cuerpo de la noticia. */
export async function getHeadlines(): Promise<Headline[]> {
  if (!newsWindowOpen()) return [];
  const batches = await Promise.all(NEWS_SOURCES.map(async (source) => {
    try {
      const res = await fetch(source.url, {
        headers: {
          accept: "application/rss+xml, application/xml, text/xml",
          "user-agent": "laopiniondelpueblo.eu/actualidad",
        },
        next: { revalidate: 300, tags: ["actualidad"] },
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) return [];
      return parseRss(await res.text(), source.name);
    } catch {
      return [];
    }
  }));
  return selectHeadlines(batches.flat());
}
