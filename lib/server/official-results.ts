import { getVotePool } from "./vote-db.ts";
import { readRecuento, saveRecuento } from "./recuento.ts";
import type { RecuentoPayload } from "../election-night.ts";
import {
  INTERIOR_CATALOG_URL, INTERIOR_HOME_URL, inResultsWindow, interiorHomeToRecuento, type InteriorPartyName,
} from "../official-results.ts";

const hasDb = () => /^postgres(?:ql)?:\/\//.test(process.env.VOTE_DATABASE_URL ?? "");
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let memory: RecuentoPayload | null = null;
let names: Record<string, InteriorPartyName> | null = null;
let lastAttempt = 0;
let lastStamp = "";
let inflight: Promise<void> | null = null;
let lastError: string | null = null;

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { accept: "application/json", "user-agent": UA },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) throw new Error(`UPSTREAM_${res.status}`);
  return res.json();
}

function catalogNames(catalog: unknown): Record<string, InteriorPartyName> {
  const elections = (catalog as { elecciones?: { eleccion?: number; convocatoria?: Record<string, { partidos?: Record<string, { siglas?: string; nombre?: string }> }> }[] }).elecciones ?? [];
  const parties = elections.find((e) => e.eleccion === 2)?.convocatoria?.["11-26"]?.partidos ?? {};
  const out: Record<string, InteriorPartyName> = {};
  for (const [code, party] of Object.entries(parties)) {
    if (party?.siglas && party?.nombre) out[code] = { siglas: party.siglas, nombre: party.nombre };
  }
  return out;
}

/**
 * Lee la web pública de resultados del Ministerio, sin clave. Una petición
 * cada 10 segundos y solo desde el servidor. Fuera de la tarde-noche del
 * 29-N no llama. Si el fichero nuevo viene a cero y ya teníamos escaños, se
 * conserva el anterior.
 */
export function refreshOfficialRecuento(now = new Date()): Promise<void> {
  if (!inResultsWindow(now)) return Promise.resolve();
  if (inflight) return inflight;
  if (Date.now() - lastAttempt < 10_000) return Promise.resolve();
  lastAttempt = Date.now();
  inflight = (async () => {
    const home = await getJson(INTERIOR_HOME_URL) as { escrutinio?: { envio?: unknown }; avances?: { envio?: unknown } };
    names ??= catalogNames(await getJson(INTERIOR_CATALOG_URL));
    if (!Object.keys(names).length) throw new Error("NO_CATALOG");
    const stamp = `${home.escrutinio?.envio ?? ""}|${home.avances?.envio ?? ""}`;
    if (stamp === lastStamp && memory) return;
    const payload = interiorHomeToRecuento(home, names);
    const hadSeats = memory?.parties.some((p) => p.seats > 0) ?? false;
    if (hadSeats && payload.parties.every((p) => p.seats === 0) && (payload.scrutinized ?? 0) === 0) return;
    memory = payload;
    lastStamp = stamp;
    lastError = null;
    if (hasDb()) await saveRecuento(getVotePool(), payload);
  })().catch((e: unknown) => {
    lastError = e instanceof Error ? e.message : "UPSTREAM_ERROR";
  }).finally(() => {
    inflight = null;
  });
  return inflight;
}

export function rememberedRecuento() {
  return memory;
}

export function officialRefreshStatus() {
  return { at: lastAttempt ? new Date(lastAttempt).toISOString() : null, seq: lastStamp || null, error: lastError };
}

/** Lo último guardado: base de datos si responde, y si no la copia en memoria de esta instancia. */
export async function readLatestRecuento(): Promise<RecuentoPayload | null> {
  if (!hasDb()) return memory;
  try {
    return await readRecuento(getVotePool());
  } catch {
    return memory;
  }
}
