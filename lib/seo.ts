/**
 * SEO: dominio canónico, palabras clave y datos estructurados (schema.org).
 * Nunca presentamos el sondeo como encuesta oficial ni lo asociamos al CIS.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.laopiniondelpueblo.eu").replace(/\/$/, "");
export const SITE_NAME = "El Pueblo Opina";
export const ELECTION_DATE = "2026-11-29";
export const ELECTION_NAME = "Elecciones generales 2026";

export const KEYWORDS = [
  "quejas vecinales", "quejas vecinales España", "quejas del barrio", "bache en mi calle", "farola rota",
  "incidencias en la vía pública", "desperfectos del barrio", "reportar un bache",
  "quejas del municipio", "acera rota", "basura en la calle",
];

export const abs = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export type JsonLd = Record<string, unknown>;

export const organizationLd: JsonLd = {
  "@type": "Organization",
  "@id": abs("/#organizacion"),
  name: SITE_NAME,
  url: abs("/"),
  logo: abs("/icon.svg"),
  description: "Quejas vecinales por municipio. Un desperfecto de la calle —bache, farola, basura, acera— publicado por quien quiera contarlo. No es un parte del ayuntamiento.",
};

export const websiteLd: JsonLd = {
  "@type": "WebSite",
  "@id": abs("/#web"),
  name: SITE_NAME,
  alternateName: ["La Opinión del Pueblo", "laopiniondelpueblo.eu"],
  url: abs("/"),
  description: "Quejas vecinales de tu municipio: bache, farola, basura o acera. Voluntario y no es un parte oficial del ayuntamiento.",
  inLanguage: "es-ES",
  publisher: { "@id": abs("/#organizacion") },
};

export const electionEventLd: JsonLd = {
  "@type": "Event",
  "@id": abs("/#elecciones-2026"),
  name: "Elecciones generales de España 2026 (Congreso y Senado)",
  startDate: `${ELECTION_DATE}T09:00:00+01:00`,
  endDate: `${ELECTION_DATE}T21:00:00+01:00`, // cierre en Canarias (20:00 hora canaria)
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: { "@type": "Country", name: "España" },
  organizer: { "@type": "GovernmentOrganization", name: "Junta Electoral Central", url: "https://www.juntaelectoralcentral.es" },
  description: "Elecciones a Cortes Generales convocadas por el Real Decreto 806/2026 (BOE de 6 de octubre de 2026). 350 diputados en 52 circunscripciones.",
};

/** Debate a cuatro del 26-N: cada candidato con su partido. */
export const debateEventLd: JsonLd = {
  "@type": "Event",
  "@id": abs("/quien-gano-el-debate#debate"),
  name: "Debate electoral a cuatro de las elecciones generales 2026",
  description:
    "Último debate de la campaña de las elecciones generales del 29 de noviembre de 2026, entre Pedro Sánchez (PSOE), Alberto Núñez Feijóo (PP), Santiago Abascal (Vox) y Ada Colau (Frente Amplio). Temas: vivienda; economía y fiscalidad; políticas sociales y servicios públicos; corrupción y regeneración democrática; migración y política exterior.",
  startDate: "2026-11-26T22:00:00+01:00",
  endDate: "2026-11-27T00:00:00+01:00",
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
  location: { "@type": "VirtualLocation", url: "https://www.rtve.es/play/" },
  inLanguage: "es-ES",
  image: abs("/debate/og-debate.jpg"),
  url: abs("/quien-gano-el-debate"),
  superEvent: { "@id": abs("/#elecciones-2026") },
  performer: [
    ["Pedro Sánchez", "Partido Socialista Obrero Español", "PSOE"],
    ["Alberto Núñez Feijóo", "Partido Popular", "PP"],
    ["Santiago Abascal", "Vox", "Vox"],
    ["Ada Colau", "Frente Amplio", "FA"],
  ].map(([name, party, short]) => ({
    "@type": "Person",
    name,
    affiliation: { "@type": "Organization", name: party, alternateName: short },
  })),
};

export function breadcrumbLd(items: { name: string; path: string }[]): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function faqLd(qa: readonly (readonly [string, string])[]): JsonLd {
  return {
    "@type": "FAQPage",
    mainEntity: qa.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

/** Serializa varios nodos en un único @graph, escapando "<" para no romper el <script>. */
export function ldJson(...nodes: JsonLd[]): string {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
}
