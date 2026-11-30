/**
 * La queja de la calle, con las mismas categorías que la herramienta vecinal.
 * Aquí el parte es escrito y va ligado a un municipio del catálogo INE.
 * No es un parte oficial del ayuntamiento.
 */
import { displayName, municipalityByCode, provinceByCode } from "./territories.ts";

export const QUEJAS_PATH = "/quejas";

export const CALLE_CATEGORIES = {
  bache: "Calzada o bache",
  acera: "Acera o pavimento",
  farola: "Farola o alumbrado",
  basura: "Basura o limpieza",
  agua: "Agua o alcantarilla",
  arbol: "Árbol o zona verde",
  banco: "Mobiliario urbano",
  senal: "Señal o semáforo",
  acceso: "Barrera o rampa",
  parque: "Parque infantil",
  obra: "Obra o solar",
  pintadas: "Pintadas o vandalismo",
  animales: "Animales o plagas",
  otros: "Otra cosa",
} as const;

export type CalleCategory = keyof typeof CALLE_CATEGORIES;

const ALIAS = /^[\p{L}\p{N} ]{2,24}$/u;

export function cleanAlias(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const alias = value.normalize("NFC").trim().replace(/\s+/g, " ");
  if (!alias) return null;
  if (!ALIAS.test(alias) || /https?:|www\./i.test(alias)) return null;
  return alias;
}

export function cleanComplaintText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.normalize("NFC").replace(/\s+/g, " ").trim();
  if (text.length < 20 || text.length > 600) return null;
  if (/https?:|www\.|<|>/.test(text)) return null;
  return text;
}

export function isCalleCategory(value: unknown): value is CalleCategory {
  return typeof value === "string" && value in CALLE_CATEGORIES;
}

export type ComplaintDraft = {
  municipalityCode: string;
  category: CalleCategory;
  body: string;
  alias: string | null;
};

export function parseComplaint(input: Record<string, unknown>): ComplaintDraft | null {
  if (typeof input.municipalityCode !== "string" || !municipalityByCode.has(input.municipalityCode)) return null;
  if (!isCalleCategory(input.category)) return null;
  const body = cleanComplaintText(input.body);
  if (!body) return null;
  const aliasRaw = typeof input.alias === "string" ? input.alias.trim() : "";
  if (aliasRaw && !cleanAlias(aliasRaw)) return null;
  return { municipalityCode: input.municipalityCode, category: input.category, body, alias: aliasRaw ? cleanAlias(aliasRaw) : null };
}

export function placeLabel(code: string) {
  const municipality = municipalityByCode.get(code);
  if (!municipality) return null;
  const province = provinceByCode.get(municipality.provinceCode);
  return {
    municipality: displayName(municipality.name),
    province: province ? displayName(province.name) : "",
  };
}
