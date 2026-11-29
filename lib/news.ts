/**
 * Última hora de la jornada: solo titular, enlace y fecha del canal RSS del medio.
 * No se guarda el cuerpo de la noticia. Los titulares que parecen un sondeo
 * (estimación, pie de urna, intención de voto) no se publican: la veda dura
 * hasta las 21:00 y un alias no la levanta.
 */
export type Headline = { title: string; url: string; publishedAt: string | null; source: string };

/** La franja de actualidad cierra a las 20:00 peninsulares (cierre de colegios en la Península). */
export const NEWS_UNTIL = new Date("2026-11-29T19:00:00Z");
export const newsWindowOpen = (now = new Date()) => now < NEWS_UNTIL;

/** RSS público de Europa Press (solo titular y enlace; el texto sigue en su web). */
export const NEWS_SOURCES = [
  { name: "Europa Press", url: "https://www.europapress.es/rss/rss.aspx" },
] as const;

const POLL_RE = /sondeo|encuesta|estimaci[oó]n|pie de urna|intenci[oó]n de voto|tracking/i;
const TOPIC_RE = /elecci|29[\s-]?n|congreso|participaci|colegio|escrutinio|recuento|candidat|diputad|sufragio|votaci[oó]n|\burnas\b|censo electoral/i;

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(item: string, name: string) {
  const match = item.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return match ? decode(match[1]) : "";
}

/** Lee un RSS 2.0 y se queda con titular, enlace y fecha. Ignora la descripción. */
export function parseRss(xml: string, source: string): Headline[] {
  const out: Headline[] = [];
  for (const item of xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? []) {
    const title = tag(item, "title");
    const url = tag(item, "link");
    const rawDate = tag(item, "pubDate");
    if (!title || title.length > 200 || !/^https?:\/\//i.test(url)) continue;
    const published = rawDate ? new Date(rawDate) : null;
    out.push({
      title,
      url,
      publishedAt: published && !Number.isNaN(published.getTime()) ? published.toISOString() : null,
      source,
    });
  }
  return out;
}

/** Prioriza la jornada electoral y descarta cualquier titular que publique un sondeo. */
export function selectHeadlines(items: readonly Headline[], limit = 8): Headline[] {
  const seen = new Set<string>();
  const clean: Headline[] = [];
  for (const item of items) {
    if (POLL_RE.test(item.title)) continue;
    const key = item.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(item);
  }
  const topic = clean.filter((item) => TOPIC_RE.test(item.title));
  const rest = clean.filter((item) => !TOPIC_RE.test(item.title));
  return (topic.length >= 4 ? topic : [...topic, ...rest]).slice(0, limit);
}
