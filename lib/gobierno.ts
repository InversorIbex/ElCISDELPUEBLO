/**
 * El gobierno, día a día. El voto se abre cuando haya gobierno formado:
 * hasta entonces no se publica ninguna nota ni ninguna media.
 * El programa y las medidas salen de ficheros editados a mano, con fuente.
 * No se inventan promesas.
 */
import programa from "../data/gobierno/programa.json" with { type: "json" };
import medidas from "../data/gobierno/medidas.json" with { type: "json" };

export const GOBIERNO_PATH = "/gobierno";

/** Fecha Madrid (AAAA-MM-DD) en la que toma posesión el gobierno. Null = todavía no hay gobierno. */
export const GOVERNMENT_FORMED_ON: string | null = null;

export const GRADES = [
  { value: 1, label: "Muy mal" },
  { value: 2, label: "Mal" },
  { value: 3, label: "Regular" },
  { value: 4, label: "Bien" },
  { value: 5, label: "Muy bien" },
] as const;

export type Grade = (typeof GRADES)[number]["value"];
export type PledgeStatus = "pendiente" | "en-curso" | "cumplido" | "incumplido";
export const PLEDGE_STATUS: Record<PledgeStatus, string> = {
  pendiente: "Pendiente",
  "en-curso": "En curso",
  cumplido: "Cumplido",
  incumplido: "Incumplido",
};

export type Pledge = { id: string; area: string; text: string; source: string; status: PledgeStatus };
export type Measure = { id: string; date: string; title: string; summary: string; source: string };

const ID = /^[a-z0-9-]{2,40}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = new Set<PledgeStatus>(["pendiente", "en-curso", "cumplido", "incumplido"]);

export function madridDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

export function governmentOpen(now = new Date()) {
  const formed: string | null = GOVERNMENT_FORMED_ON;
  return formed !== null && madridDay(now) >= formed;
}

export function isGrade(value: unknown): value is Grade {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export function cleanNote(value: unknown): string | null {
  if (value == null || value === "") return "";
  if (typeof value !== "string") return null;
  const text = value.normalize("NFC").replace(/\s+/g, " ").trim();
  if (text.length > 180) return null;
  if (/https?:|www\.|<|>/.test(text)) return null;
  return text;
}

function asId(value: unknown) {
  return typeof value === "string" && ID.test(value) ? value : null;
}

export function readPledges(rows: unknown = programa): Pledge[] {
  if (!Array.isArray(rows)) return [];
  const out: Pledge[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const id = asId(r.id);
    const status = STATUSES.has(r.status as PledgeStatus) ? r.status as PledgeStatus : null;
    const area = typeof r.area === "string" ? r.area.trim() : "";
    const text = typeof r.text === "string" ? r.text.trim() : "";
    const source = typeof r.source === "string" ? r.source.trim() : "";
    if (!id || !status || area.length < 2 || area.length > 40 || text.length < 12 || text.length > 400 || source.length < 8 || source.length > 300) continue;
    out.push({ id, area, text, source, status });
  }
  return out;
}

export function readMeasures(rows: unknown = medidas): Measure[] {
  if (!Array.isArray(rows)) return [];
  const out: Measure[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const id = asId(r.id);
    const date = typeof r.date === "string" && DAY.test(r.date) ? r.date : null;
    const title = typeof r.title === "string" ? r.title.trim() : "";
    const summary = typeof r.summary === "string" ? r.summary.trim() : "";
    const source = typeof r.source === "string" ? r.source.trim() : "";
    if (!id || !date || title.length < 8 || title.length > 140 || summary.length < 12 || summary.length > 400 || source.length < 8 || source.length > 300) continue;
    out.push({ id, date, title, summary, source });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export const PLEDGES = readPledges();
export const MEASURES = readMeasures();
