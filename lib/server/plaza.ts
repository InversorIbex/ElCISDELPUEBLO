/**
 * Quejas de la calle y votos del gobierno. El navegador solo se guarda como
 * HMAC. Las notas y las medias del gobierno no se leen hasta que haya gobierno.
 */
import { createHmac, randomUUID } from "node:crypto";
import type { Pool } from "pg";
import { CALLE_CATEGORIES, placeLabel, type ComplaintDraft } from "../calle.ts";
import { MEASURES, PLEDGES, cleanNote, governmentOpen, isGrade, madridDay, type Grade } from "../gobierno.ts";

export const PLAZA_SCHEMA_SQL = [
  "CREATE SCHEMA IF NOT EXISTS poll_private",
  `CREATE TABLE IF NOT EXISTS poll_private.calle_quejas (
    id uuid PRIMARY KEY,
    municipality_code text NOT NULL,
    category text NOT NULL,
    body text NOT NULL CHECK (char_length(body) BETWEEN 20 AND 600),
    alias text CHECK (alias IS NULL OR char_length(alias) BETWEEN 2 AND 24),
    created_at timestamptz NOT NULL DEFAULT now())`,
  "CREATE INDEX IF NOT EXISTS calle_quejas_muni_idx ON poll_private.calle_quejas (municipality_code, created_at DESC)",
  `CREATE TABLE IF NOT EXISTS poll_private.calle_ip_window (
    ip_digest char(64) NOT NULL CHECK (ip_digest ~ '^[a-f0-9]{64}$'),
    hit_at timestamptz NOT NULL DEFAULT now())`,
  "CREATE INDEX IF NOT EXISTS calle_ip_window_idx ON poll_private.calle_ip_window (ip_digest, hit_at)",
  `CREATE TABLE IF NOT EXISTS poll_private.gobierno_voto_dia (
    day date NOT NULL,
    browser_digest char(64) NOT NULL CHECK (browser_digest ~ '^[a-f0-9]{64}$'),
    grade smallint NOT NULL CHECK (grade BETWEEN 1 AND 5),
    note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 180),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (day, browser_digest))`,
  `CREATE TABLE IF NOT EXISTS poll_private.gobierno_voto_medida (
    measure_id text NOT NULL,
    browser_digest char(64) NOT NULL CHECK (browser_digest ~ '^[a-f0-9]{64}$'),
    value text NOT NULL CHECK (value IN ('a-favor', 'en-contra')),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (measure_id, browser_digest))`,
  `CREATE TABLE IF NOT EXISTS poll_private.gobierno_voto_promesa (
    pledge_id text NOT NULL,
    browser_digest char(64) NOT NULL CHECK (browser_digest ~ '^[a-f0-9]{64}$'),
    value text NOT NULL CHECK (value IN ('cumplido', 'no-cumplido')),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (pledge_id, browser_digest))`,
  "ALTER TABLE poll_private.calle_quejas ENABLE ROW LEVEL SECURITY",
  "ALTER TABLE poll_private.calle_ip_window ENABLE ROW LEVEL SECURITY",
  "ALTER TABLE poll_private.gobierno_voto_dia ENABLE ROW LEVEL SECURITY",
  "ALTER TABLE poll_private.gobierno_voto_medida ENABLE ROW LEVEL SECURITY",
  "ALTER TABLE poll_private.gobierno_voto_promesa ENABLE ROW LEVEL SECURITY",
  "REVOKE ALL ON poll_private.calle_quejas, poll_private.calle_ip_window, poll_private.gobierno_voto_dia, poll_private.gobierno_voto_medida, poll_private.gobierno_voto_promesa FROM PUBLIC",
];

const g = globalThis as typeof globalThis & { __plazaSchema?: WeakMap<Pool, Promise<void>> };
export function ensurePlazaSchema(pool: Pool): Promise<void> {
  g.__plazaSchema ??= new WeakMap();
  let ready = g.__plazaSchema.get(pool);
  if (!ready) {
    ready = (async () => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock(79421040)");
        for (const statement of PLAZA_SCHEMA_SQL) await client.query(statement);
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    })();
    ready.catch(() => g.__plazaSchema?.delete(pool));
    g.__plazaSchema.set(pool, ready);
  }
  return ready;
}

const hmac = (secret: string, scope: string, value: string) =>
  createHmac("sha256", secret).update(`plaza:${scope}`).update("\0").update(value).digest("hex");

const tokenOk = (token: string) => /^[a-f0-9]{64}$/.test(token);

export type PublicComplaint = {
  id: string;
  municipalityCode: string;
  municipality: string;
  province: string;
  category: string;
  categoryLabel: string;
  body: string;
  alias: string;
  createdAt: string;
};

export async function listComplaints(pool: Pool, municipalityCode: string | null): Promise<PublicComplaint[]> {
  await ensurePlazaSchema(pool);
  const r = await pool.query<{ id: string; municipality_code: string; category: string; body: string; alias: string | null; created_at: Date }>(
    `SELECT id, municipality_code, category, body, alias, created_at
       FROM poll_private.calle_quejas
      WHERE ($1::text IS NULL OR municipality_code = $1)
      ORDER BY created_at DESC
      LIMIT 40`,
    [municipalityCode],
  );
  return r.rows.flatMap((row) => {
    const place = placeLabel(row.municipality_code);
    if (!place || !(row.category in CALLE_CATEGORIES)) return [];
    return [{
      id: row.id,
      municipalityCode: row.municipality_code,
      municipality: place.municipality,
      province: place.province,
      category: row.category,
      categoryLabel: CALLE_CATEGORIES[row.category as keyof typeof CALLE_CATEGORIES],
      body: row.body,
      alias: row.alias || "Vecino",
      createdAt: new Date(row.created_at).toISOString(),
    }];
  });
}

export async function saveComplaint(pool: Pool, secret: string, draft: ComplaintDraft, ip: string): Promise<
  { accepted: true; id: string } | { accepted: false; code: "IP_WINDOW_LIMIT"; retryAfterSeconds: number }
> {
  if (secret.length < 32) throw new Error("HMAC_SECRET_REQUIRED");
  await ensurePlazaSchema(pool);
  const ipHash = hmac(secret, "calle-ip", ip);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [ipHash]);
    await client.query("DELETE FROM poll_private.calle_ip_window WHERE ip_digest=$1 AND hit_at <= now() - interval '1 hour'", [ipHash]);
    const window = await client.query<{ used: number; retry: number | null }>(
      `SELECT count(*)::int AS used,
              ceil(extract(epoch FROM min(hit_at) + interval '1 hour' - now()))::int AS retry
         FROM poll_private.calle_ip_window WHERE ip_digest=$1`,
      [ipHash],
    );
    if (window.rows[0].used >= 8) {
      await client.query("ROLLBACK");
      return { accepted: false, code: "IP_WINDOW_LIMIT", retryAfterSeconds: Math.max(1, window.rows[0].retry ?? 1) };
    }
    const id = randomUUID();
    await client.query("INSERT INTO poll_private.calle_ip_window(ip_digest) VALUES($1)", [ipHash]);
    await client.query(
      "INSERT INTO poll_private.calle_quejas(id, municipality_code, category, body, alias) VALUES($1,$2,$3,$4,$5)",
      [id, draft.municipalityCode, draft.category, draft.body, draft.alias],
    );
    await client.query("COMMIT");
    return { accepted: true, id };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

export type DayPoint = { day: string; count: number; average: number | null };
export type GobiernoPublic = {
  day: string;
  formed: boolean;
  today: { count: number; average: number | null };
  series: DayPoint[];
  notes: { grade: number; text: string; at: string }[];
  measures: { id: string; aFavor: number; enContra: number }[];
  pledges: { id: string; cumplido: number; noCumplido: number }[];
  mine: { grade: Grade; note: string } | null;
};

const emptyGobierno = (now: Date): GobiernoPublic => ({
  day: madridDay(now),
  formed: false,
  today: { count: 0, average: null },
  series: [],
  notes: [],
  measures: MEASURES.map((m) => ({ id: m.id, aFavor: 0, enContra: 0 })),
  pledges: PLEDGES.map((p) => ({ id: p.id, cumplido: 0, noCumplido: 0 })),
  mine: null,
});

export async function readGobierno(pool: Pool, secret: string, browserToken: string | null, now = new Date()): Promise<GobiernoPublic> {
  if (!governmentOpen(now)) return emptyGobierno(now);
  await ensurePlazaSchema(pool);
  const day = madridDay(now);
  const browser = browserToken && tokenOk(browserToken) ? hmac(secret, "gobierno-browser", browserToken) : null;
  const [today, series, notes, measures, pledges, mine] = await Promise.all([
    pool.query<{ count: number; average: number | null }>(
      "SELECT count(*)::int AS count, round(avg(grade)::numeric, 1)::float8 AS average FROM poll_private.gobierno_voto_dia WHERE day=$1",
      [day],
    ),
    pool.query<{ day: Date; count: number; average: number | null }>(
      `SELECT day, count(*)::int AS count, round(avg(grade)::numeric, 1)::float8 AS average
         FROM poll_private.gobierno_voto_dia GROUP BY day ORDER BY day DESC LIMIT 14`,
    ),
    pool.query<{ grade: number; note: string; created_at: Date }>(
      `SELECT grade, note, created_at FROM poll_private.gobierno_voto_dia
        WHERE day=$1 AND note <> '' ORDER BY created_at DESC LIMIT 30`,
      [day],
    ),
    pool.query<{ measure_id: string; value: string; n: number }>(
      "SELECT measure_id, value, count(*)::int AS n FROM poll_private.gobierno_voto_medida GROUP BY 1, 2",
    ),
    pool.query<{ pledge_id: string; value: string; n: number }>(
      "SELECT pledge_id, value, count(*)::int AS n FROM poll_private.gobierno_voto_promesa GROUP BY 1, 2",
    ),
    browser
      ? pool.query<{ grade: Grade; note: string }>(
        "SELECT grade, note FROM poll_private.gobierno_voto_dia WHERE day=$1 AND browser_digest=$2",
        [day, browser],
      )
      : Promise.resolve({ rows: [] as { grade: Grade; note: string }[] }),
  ]);
  const measureCount = new Map(measures.rows.map((r) => [`${r.measure_id}:${r.value}`, r.n]));
  const pledgeCount = new Map(pledges.rows.map((r) => [`${r.pledge_id}:${r.value}`, r.n]));
  return {
    day,
    formed: true,
    today: { count: today.rows[0]?.count ?? 0, average: today.rows[0]?.average ?? null },
    series: series.rows.map((r) => ({ day: dayText(r.day), count: r.count, average: r.average })),
    notes: notes.rows.map((r) => ({ grade: r.grade, text: r.note, at: new Date(r.created_at).toISOString() })),
    measures: MEASURES.map((m) => ({
      id: m.id,
      aFavor: measureCount.get(`${m.id}:a-favor`) ?? 0,
      enContra: measureCount.get(`${m.id}:en-contra`) ?? 0,
    })),
    pledges: PLEDGES.map((p) => ({
      id: p.id,
      cumplido: pledgeCount.get(`${p.id}:cumplido`) ?? 0,
      noCumplido: pledgeCount.get(`${p.id}:no-cumplido`) ?? 0,
    })),
    mine: mine.rows[0] ?? null,
  };
}

export async function saveDayVote(pool: Pool, secret: string, browserToken: string, grade: unknown, note: unknown, now = new Date()): Promise<
  { accepted: true } | { accepted: false; code: "NOT_FORMED" | "INVALID_GRADE" | "INVALID_NOTE" | "INVALID_TOKEN" | "ALREADY_VOTED" }
> {
  if (!governmentOpen(now)) return { accepted: false, code: "NOT_FORMED" };
  if (!isGrade(grade)) return { accepted: false, code: "INVALID_GRADE" };
  const text = cleanNote(note);
  if (text === null) return { accepted: false, code: "INVALID_NOTE" };
  if (!tokenOk(browserToken)) return { accepted: false, code: "INVALID_TOKEN" };
  if (secret.length < 32) throw new Error("HMAC_SECRET_REQUIRED");
  await ensurePlazaSchema(pool);
  const inserted = await pool.query(
    `INSERT INTO poll_private.gobierno_voto_dia(day, browser_digest, grade, note)
     VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING grade`,
    [madridDay(now), hmac(secret, "gobierno-browser", browserToken), grade, text],
  );
  return inserted.rowCount ? { accepted: true } : { accepted: false, code: "ALREADY_VOTED" };
}

export async function saveMeasureVote(pool: Pool, secret: string, browserToken: string, measureId: unknown, value: unknown, now = new Date()): Promise<
  { accepted: true } | { accepted: false; code: "NOT_FORMED" | "INVALID_MEASURE" | "INVALID_VALUE" | "INVALID_TOKEN" | "ALREADY_VOTED" }
> {
  if (!governmentOpen(now)) return { accepted: false, code: "NOT_FORMED" };
  if (typeof measureId !== "string" || !MEASURES.some((m) => m.id === measureId)) return { accepted: false, code: "INVALID_MEASURE" };
  if (value !== "a-favor" && value !== "en-contra") return { accepted: false, code: "INVALID_VALUE" };
  if (!tokenOk(browserToken)) return { accepted: false, code: "INVALID_TOKEN" };
  if (secret.length < 32) throw new Error("HMAC_SECRET_REQUIRED");
  await ensurePlazaSchema(pool);
  const inserted = await pool.query(
    `INSERT INTO poll_private.gobierno_voto_medida(measure_id, browser_digest, value)
     VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING value`,
    [measureId, hmac(secret, "gobierno-browser", browserToken), value],
  );
  return inserted.rowCount ? { accepted: true } : { accepted: false, code: "ALREADY_VOTED" };
}

export async function savePledgeVote(pool: Pool, secret: string, browserToken: string, pledgeId: unknown, value: unknown, now = new Date()): Promise<
  { accepted: true } | { accepted: false; code: "NOT_FORMED" | "INVALID_PLEDGE" | "INVALID_VALUE" | "INVALID_TOKEN" | "ALREADY_VOTED" }
> {
  if (!governmentOpen(now)) return { accepted: false, code: "NOT_FORMED" };
  if (typeof pledgeId !== "string" || !PLEDGES.some((p) => p.id === pledgeId)) return { accepted: false, code: "INVALID_PLEDGE" };
  if (value !== "cumplido" && value !== "no-cumplido") return { accepted: false, code: "INVALID_VALUE" };
  if (!tokenOk(browserToken)) return { accepted: false, code: "INVALID_TOKEN" };
  if (secret.length < 32) throw new Error("HMAC_SECRET_REQUIRED");
  await ensurePlazaSchema(pool);
  const inserted = await pool.query(
    `INSERT INTO poll_private.gobierno_voto_promesa(pledge_id, browser_digest, value)
     VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING value`,
    [pledgeId, hmac(secret, "gobierno-browser", browserToken), value],
  );
  return inserted.rowCount ? { accepted: true } : { accepted: false, code: "ALREADY_VOTED" };
}

function dayText(value: Date | string) {
  if (typeof value === "string") return value.slice(0, 10);
  const y = value.getUTCFullYear();
  const m = String(value.getUTCMonth() + 1).padStart(2, "0");
  const d = String(value.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
