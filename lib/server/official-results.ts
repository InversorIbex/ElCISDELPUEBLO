import { getVotePool } from "./vote-db.ts";
import { readRecuento, saveRecuento } from "./recuento.ts";
import type { RecuentoPayload } from "../election-night.ts";
import { OFFICIAL_MANIFEST, inResultsWindow, scopeToRecuento } from "../official-results.ts";

const hasDb = () => /^postgres(?:ql)?:\/\//.test(process.env.VOTE_DATABASE_URL ?? "");

type Manifest = { seq?: unknown; phase?: unknown; embargo?: unknown; counted_pct?: unknown; base?: unknown };

let memory: RecuentoPayload | null = null;
let lastAttempt = 0;
let lastSeq: unknown = undefined;
let inflight: Promise<void> | null = null;
let lastError: string | null = null;

async function getJson(url: string, key: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { accept: "application/json", "x-api-key": key, "user-agent": "laopiniondelpueblo.eu/recuento" },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`UPSTREAM_${res.status}`);
  return res.json();
}

/**
 * Una lectura del manifiesto cada 10 segundos, como pide la API (su caché es de
 * 5 segundos: pedirla cada segundo no trae un escrutinio nuevo). Solo baja
 * `es.json` cuando cambia `seq`. Sin clave o fuera de la noche, no llama.
 */
export function refreshOfficialRecuento(now = new Date()): Promise<void> {
  const key = process.env.GENERALES29N_API_KEY ?? "";
  if (key.length < 8 || !inResultsWindow(now)) return Promise.resolve();
  if (inflight) return inflight;
  if (Date.now() - lastAttempt < 10_000) return Promise.resolve();
  lastAttempt = Date.now();
  inflight = (async () => {
    const manifest = await getJson(OFFICIAL_MANIFEST, key) as Manifest;
    if (manifest.seq === lastSeq && memory) return;
    const rawBase = typeof manifest.base === "string" ? manifest.base : "";
    if (!rawBase) throw new Error("NO_BASE");
    const scope = await getJson(new URL("es.json", rawBase.endsWith("/") ? rawBase : `${rawBase}/`).href, key);
    const payload = scopeToRecuento(scope, manifest);
    memory = payload;
    lastSeq = manifest.seq;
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
  return { at: lastAttempt ? new Date(lastAttempt).toISOString() : null, seq: lastSeq ?? null, error: lastError };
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
