/**
 * Traduce el JSON de España de la API de Generales 29N (fuente: Ministerio del
 * Interior) al recuento de esta web. No inventa escaños: si el fichero viene
 * en embargo, el resultado queda vacío y solo puede salir la participación.
 */
import { parseRecuento, type RecuentoPayload } from "./election-night.ts";
import { groupForCandidacy, normalize } from "./party-groups.ts";
import { PORRA_PARTIES } from "./porra.ts";

export const OFFICIAL_MANIFEST = "https://api.generales29n.com/v1/congreso-2026-11/manifest.json";
/** De las 13:00 a las 04:00 peninsulares: avances de participación y escrutinio. */
export const RESULTS_WINDOW_START = new Date("2026-11-29T12:00:00Z");
export const RESULTS_WINDOW_END = new Date("2026-11-30T03:00:00Z");
export const inResultsWindow = (now = new Date()) => now >= RESULTS_WINDOW_START && now < RESULTS_WINDOW_END;

const IDS = new Set(PORRA_PARTIES.map((p) => p.id));
const FAMILY: Record<string, string> = {
  pp: "PP", psoe: "PSOE", vox: "VOX", podemos: "PODEMOS",
  frenteamplio: "FA", fa: "FA", sumar: "FA",
  erc: "ERC", junts: "JUNTS", bildu: "BILDU", ehbildu: "BILDU",
  pnv: "PNV", eaj: "PNV", bng: "BNG", cc: "CC", upn: "UPN", salf: "SALF",
};

type Row = { acronym?: unknown; name?: unknown; family?: unknown; votes?: unknown; pct?: unknown; seats?: unknown };
type Scope = {
  turnout?: {
    pct?: unknown;
    advance_1_pct?: unknown;
    advance_2_pct?: unknown;
    ref?: { election?: unknown; pct?: unknown; advance_1_pct?: unknown; advance_2_pct?: unknown };
  };
  counted?: { pct?: unknown };
  totals?: { valid?: unknown };
  results?: unknown;
  seats_provisional?: unknown;
};

const num = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;

function partyId(row: Row): string {
  const blob = normalize(`${String(row.acronym ?? "")} ${String(row.name ?? "")}`);
  if (/\bCOMPROMIS\b/.test(blob)) return "OTROS";
  const family = String(row.family ?? "").toLowerCase().replace(/[^a-z]/g, "");
  if (FAMILY[family]) return FAMILY[family];
  const group = groupForCandidacy(blob);
  if (group.id === "SUMAR") return "FA";
  return IDS.has(group.id) ? group.id : "OTROS";
}

/**
 * El manifiesto dice la fase. `embargo: true` (hasta las 21:00 en la API) borra
 * candidaturas aunque el fichero trajera alguna.
 */
export function scopeToRecuento(scope: unknown, manifest: { phase?: unknown; embargo?: unknown; counted_pct?: unknown } = {}): RecuentoPayload {
  const data = (scope && typeof scope === "object" ? scope : {}) as Scope;
  const embargo = manifest.embargo === true;
  const rows = !embargo && Array.isArray(data.results) ? data.results as Row[] : [];
  const valid = num(data.totals?.valid);
  const acc = new Map<string, { seats: number; votes: number; pct: number }>();
  for (const row of rows) {
    const id = partyId(row);
    const cur = acc.get(id) ?? { seats: 0, votes: 0, pct: 0 };
    const seats = num(row.seats);
    const votes = num(row.votes);
    const pct = num(row.pct);
    if (seats !== null && seats > 0) cur.seats += Math.round(seats);
    if (votes !== null && votes > 0) cur.votes += votes;
    if (pct !== null && pct > 0) cur.pct += pct;
    acc.set(id, cur);
  }
  const parties = [...acc.entries()]
    .filter(([, v]) => v.seats > 0 || v.votes > 0 || v.pct > 0)
    .map(([id, v]) => {
      const votesPct = valid && v.votes > 0 ? Math.round((v.votes / valid) * 10000) / 100
        : Math.round(Math.min(100, v.pct) * 100) / 100;
      return { id, seats: v.seats, votesPct };
    });
  const refIs2023 = String(data.turnout?.ref?.election ?? "").includes("2023");
  const advance = (time: "14:00" | "18:00", pct: unknown, pct2023: unknown) => {
    const value = num(pct);
    if (value === null) return null;
    const previous = refIs2023 ? num(pct2023) : null;
    return { time, pct: value, pct2023: previous };
  };
  const turnoutUpdates = [
    advance("14:00", data.turnout?.advance_1_pct, data.turnout?.ref?.advance_1_pct),
    advance("18:00", data.turnout?.advance_2_pct, data.turnout?.ref?.advance_2_pct),
  ].filter((u): u is NonNullable<typeof u> => u !== null);
  const seats = parties.reduce((s, p) => s + p.seats, 0);
  const phase = String(manifest.phase ?? "");
  const final = !embargo && seats === 350 && (phase === "final" || phase === "provisional_final");
  const counted = embargo ? null : (num(data.counted?.pct) ?? num(manifest.counted_pct));
  const payload = parseRecuento({
    scrutinized: counted,
    turnout: num(data.turnout?.pct),
    turnoutUpdates,
    parties,
    final,
  });
  return { ...payload, via: "generales29n" };
}

/** Web pública del Ministerio. El Congreso es la elección 2. No hace falta clave. */
export const INTERIOR_HOME_URL = "https://resultados.29neleccionesgenerales.es/backend-difu/scope/data/getHome/2";
export const INTERIOR_CATALOG_URL = "https://resultados.29neleccionesgenerales.es/backend-difu/nomenclator/getPartidosColorAgrup";

export type InteriorPartyName = { siglas: string; nombre: string };

type Pair = { pro?: unknown };
type InteriorParty = { codigo?: unknown; cargos?: Pair; votos?: Pair; porcentaje?: Pair };
type InteriorAdvance = { hora?: unknown; participacion?: Pair; avancesAnt?: { participacion?: Pair }[] };

const pair = (value: Pair | undefined) => num(value?.pro);

/** Código de partido del Ministerio + nombre del catálogo → id de esta web. */
export function idForLabel(label: string): string {
  const blob = normalize(label);
  if (/\bCOMPROMIS\b/.test(blob)) return "OTROS";
  if (/\bUPN\b/.test(blob)) return "UPN";
  const group = groupForCandidacy(blob);
  if (group.id === "SUMAR") return "FA";
  return IDS.has(group.id) ? group.id : "OTROS";
}

/**
 * JSON de España que sirve la web pública de resultados del Ministerio
 * (`getHome/2`). Los ceros de la mañana no cuentan como participación ni como
 * escrutinio: aún no se han publicado.
 */
export function interiorHomeToRecuento(home: unknown, names: Readonly<Record<string, InteriorPartyName>>): RecuentoPayload {
  if (!home || typeof home !== "object") throw new Error("INVALID_HOME");
  const root = home as { escrutinio?: { participacion?: Pair; porcMesasEscrutadas?: Pair; votosValidos?: Pair; partidos?: unknown }; avances?: { avances?: unknown } };
  const scrutiny = root.escrutinio ?? {};
  const rows = Array.isArray(scrutiny.partidos) ? scrutiny.partidos as InteriorParty[] : [];
  const valid = pair(scrutiny.votosValidos);
  const acc = new Map<string, { seats: number; votes: number; pct: number }>();
  for (const row of rows) {
    const code = String(row.codigo ?? "");
    const known = names[code];
    const id = known ? idForLabel(`${known.siglas} ${known.nombre}`) : "OTROS";
    const cur = acc.get(id) ?? { seats: 0, votes: 0, pct: 0 };
    const seats = pair(row.cargos);
    const votes = pair(row.votos);
    const pct = pair(row.porcentaje);
    if (seats !== null && seats > 0) cur.seats += Math.round(seats);
    if (votes !== null && votes > 0) cur.votes += votes;
    if (pct !== null && pct > 0) cur.pct += pct;
    acc.set(id, cur);
  }
  const parties = [...acc.entries()]
    .filter(([, v]) => v.seats > 0 || v.votes > 0 || v.pct > 0)
    .map(([id, v]) => ({
      id,
      seats: v.seats,
      votesPct: valid && v.votes > 0 ? Math.round((v.votes / valid) * 10000) / 100 : Math.round(Math.min(100, v.pct) * 100) / 100,
    }));
  const advances = Array.isArray(root.avances?.avances) ? root.avances.avances as InteriorAdvance[] : [];
  const turnoutUpdates = advances.flatMap((advance) => {
    const time = String(advance.hora);
    const value = pair(advance.participacion);
    if ((time !== "14:00" && time !== "18:00") || value === null || value <= 0) return [];
    const previous = pair(advance.avancesAnt?.[0]?.participacion);
    return [{ time: time as "14:00" | "18:00", pct: value, pct2023: previous !== null && previous > 0 ? previous : null }];
  });
  const seats = parties.reduce((sum, party) => sum + party.seats, 0);
  const counted = pair(scrutiny.porcMesasEscrutadas);
  const turnout = pair(scrutiny.participacion);
  const payload = parseRecuento({
    scrutinized: counted !== null && counted > 0 ? counted : null,
    turnout: turnout !== null && turnout > 0 ? turnout : null,
    turnoutUpdates,
    parties,
    final: seats === 350 && (counted ?? 0) >= 99.9,
  });
  return { ...payload, via: "interior" };
}
