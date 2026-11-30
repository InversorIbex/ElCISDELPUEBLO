"use client";
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { GRADES, MEASURES, PLEDGES, PLEDGE_STATUS, type Grade, type Measure, type Pledge } from "@/lib/gobierno";
import styles from "./Plaza.module.css";

type Live = {
  enabled: boolean;
  formed: boolean;
  today: { count: number; average: number | null } | null;
  series: { day: string; count: number; average: number | null }[];
  notes: { grade: number; text: string; at: string }[];
  tally?: {
    measures: { id: string; aFavor: number; enContra: number }[];
    pledges: { id: string; cumplido: number; noCumplido: number }[];
  };
  mine: { grade: Grade; note: string } | null;
};
type TurnstileApi = { render: (el: HTMLElement, options: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void };
declare global { interface Window { turnstile?: TurnstileApi } }

const ERRORS: Record<string, string> = {
  NOT_FORMED: "El voto se abre el día en que haya gobierno.",
  ALREADY_VOTED: "Hoy ya hay un voto desde este navegador.",
  INVALID_NOTE: "La nota puede tener hasta 180 caracteres y no lleva enlaces.",
  CONSENT_REQUIRED: "Hace falta aceptar que el voto se publique sin tu nombre.",
  CHALLENGE_INVALID: "No se ha superado la comprobación antirobots. Inténtalo de nuevo.",
  SESSION_REQUIRED: "No se pudo preparar la sesión. Recarga la página.",
  VOTE_CLOSED: "La recogida todavía no está abierta en el servidor.",
  TEMPORARILY_UNAVAILABLE: "No se ha guardado. Inténtalo de nuevo.",
};

export function GobiernoDia() {
  const [live, setLive] = useState<Live | null>(null);
  const [grade, setGrade] = useState<Grade | null>(null);
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [siteKey, setSiteKey] = useState<string | undefined>();
  const [token, setToken] = useState("");
  const [scriptReady, setScriptReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);

  function reload() {
    fetch("/api/gobierno", { cache: "no-store", credentials: "same-origin" })
      .then((r) => r.json() as Promise<Live>)
      .then((d) => { if (d && typeof d.formed === "boolean") setLive(d); })
      .catch(() => {});
  }
  useEffect(() => { reload(); }, []);
  useEffect(() => {
    fetch("/api/participaciones", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => setSiteKey(s?.enabled ? s.siteKey : undefined))
      .catch(() => {});
  }, []);
  const open = Boolean(live?.enabled && live.formed && siteKey);
  useEffect(() => {
    if (!open || !scriptReady || !widgetRef.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(widgetRef.current, {
      sitekey: siteKey, action: "gobierno",
      callback: (v: string) => setToken(v),
      "expired-callback": () => setToken(""),
      "error-callback": () => setToken(""),
    });
  }, [open, scriptReady, siteKey]);
  useEffect(() => () => {
    if (widgetId.current && window.turnstile) { window.turnstile.remove(widgetId.current); widgetId.current = null; }
  }, []);

  async function send(payload: Record<string, unknown>) {
    setBusy(true); setError(""); setMsg("");
    try {
      const session = await fetch("/api/vote-session", { method: "POST", credentials: "same-origin", headers: { "x-vote-request": "1" } });
      if (!session.ok) throw new Error("SESSION_REQUIRED");
      const r = await fetch("/api/gobierno", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "x-vote-request": "1" },
        body: JSON.stringify({ ...payload, turnstileToken: token, explicitConsent: true }),
      });
      const d = await r.json() as { recorded?: boolean; code?: string };
      if (r.ok && d.recorded) { setMsg("Hecho: tu voto de hoy está guardado."); setToken(""); reload(); if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current); }
      else setError(ERRORS[d.code ?? ""] ?? "No se ha guardado el voto.");
    } catch {
      setError(ERRORS.SESSION_REQUIRED);
    } finally { setBusy(false); }
  }

  const countOf = (id: string, kind: "medida" | "promesa", side: string) => {
    const row = kind === "medida"
      ? live?.tally?.measures?.find((m) => m.id === id)
      : live?.tally?.pledges?.find((p) => p.id === id);
    if (!row) return 0;
    if (kind === "medida") return side === "a-favor" ? (row as { aFavor: number }).aFavor : (row as { enContra: number }).enContra;
    return side === "cumplido" ? (row as { cumplido: number }).cumplido : (row as { noCumplido: number }).noCumplido;
  };
  const areas = [...new Set(PLEDGES.map((p) => p.area))];

  return (
    <section className={styles.shell} id="gobierno" aria-labelledby="gobierno-title">
      <div className="eyebrow">EL GOBIERNO · UN VOTO AL DÍA</div>
      <h1 id="gobierno-title" className={styles.title}>¿Cómo va <em>la gestión?</em></h1>
      <p className={styles.lead}>
        Un voto por navegador y día, de muy mal a muy bien, y una nota si quieres. Al lado, cada medida y cada punto del programa. Voluntario y no representativo: no es un sondeo.
      </p>

      <div className={styles.card}>
        <p className={styles.score}>{live?.today?.average ?? "—"}</p>
        <p className={styles.note}>
          {live?.formed
            ? `Media de hoy. ${live.today?.count ?? 0} votos. Cada persona cuenta una vez.`
            : "El voto diario se abre el día en que haya gobierno. Todavía no hay fecha."}
        </p>
        {live?.mine && <p className={styles.ok}>Hoy ya votaste: {GRADES.find((g) => g.value === live.mine?.grade)?.label}.</p>}
        <div className={styles.grades} role="group" aria-label="Valoración de hoy">
          {GRADES.map((g) => (
            <button key={g.value} type="button" aria-pressed={grade === g.value} disabled={!live?.formed} onClick={() => setGrade(g.value)}>{g.label}</button>
          ))}
        </div>
        <label className={styles.field}>
          <span>Nota de hoy, si quieres</span>
          <textarea value={note} maxLength={180} disabled={!live?.formed} onChange={(e) => setNote(e.target.value)} placeholder="Una frase. Sin enlaces." />
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={consent} disabled={!live?.formed} onChange={(e) => setConsent(e.target.checked)} />
          <span>Acepto que la nota se publique sin mi nombre, junto a la media del día.</span>
        </label>
        {open && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={() => setScriptReady(true)} />}
        <div ref={widgetRef} />
        <button className="button" type="button" disabled={!open || !consent || !token || !grade || busy || Boolean(live?.mine)} onClick={() => void send({ kind: "dia", grade, note })}>
          {busy ? "Guardando…" : "Guardar el voto de hoy"}
        </button>
        {msg && <p className={styles.ok} role="status">{msg}</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>

      {live?.series && live.series.length > 0 && (
        <ul className={styles.list}>
          {live.series.map((day) => (
            <li key={day.day}><span className={styles.meta}>{day.day}</span> {day.average ?? "—"} · {day.count} votos</li>
          ))}
        </ul>
      )}
      {live?.notes && live.notes.length > 0 && (
        <ul className={styles.list}>
          {live.notes.map((n, i) => <li key={`${n.at}-${i}`}><span className={styles.meta}>{GRADES.find((g) => g.value === n.grade)?.label}</span> {n.text}</li>)}
        </ul>
      )}

      <h2 className={styles.title} style={{ fontSize: 32 }}>Medidas</h2>
      <p className={styles.lead}>Cada medida lleva su fuente. Se puede votar una vez: a favor o en contra.</p>
      {MEASURES.length === 0 ? <p className={styles.note}>Cuando el gobierno tome una medida, aparecerá aquí. No inventamos ninguna.</p> : (
        <ul className={styles.list}>
          {MEASURES.map((m) => <MeasureRow key={m.id} measure={m} aFavor={countOf(m.id, "medida", "a-favor")} enContra={countOf(m.id, "medida", "en-contra")} disabled={!open || !token || !consent || busy} onVote={(value) => void send({ kind: "medida", id: m.id, value })} />)}
        </ul>
      )}

      <h2 className={styles.title} style={{ fontSize: 32 }}>Programa</h2>
      <p className={styles.lead}>El listado es el programa del gobierno, frase a frase y con fuente. Al lado, si quien entra lo ve cumplido.</p>
      {PLEDGES.length === 0 ? <p className={styles.note}>Todavía no hay programa cargado. Entrará el del gobierno que se forme, sin promesas inventadas.</p> : areas.map((area) => (
        <div key={area}>
          <h3>{area}</h3>
          <ul className={styles.list}>
            {PLEDGES.filter((p) => p.area === area).map((p) => (
              <PledgeRow key={p.id} pledge={p} cumplido={countOf(p.id, "promesa", "cumplido")} noCumplido={countOf(p.id, "promesa", "no-cumplido")} disabled={!open || !token || !consent || busy} onVote={(value) => void send({ kind: "promesa", id: p.id, value })} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

function MeasureRow({ measure, aFavor, enContra, disabled, onVote }: {
  measure: Measure; aFavor: number; enContra: number; disabled: boolean; onVote: (value: "a-favor" | "en-contra") => void;
}) {
  return (
    <li>
      <p className={styles.meta}>{measure.date}</p>
      <p><strong>{measure.title}</strong></p>
      <p>{measure.summary}</p>
      <p className={styles.note}><a href={measure.source}>Fuente</a></p>
      <div className={styles.pair}>
        <button type="button" disabled={disabled} onClick={() => onVote("a-favor")}>A favor · {aFavor}</button>
        <button type="button" disabled={disabled} onClick={() => onVote("en-contra")}>En contra · {enContra}</button>
      </div>
    </li>
  );
}

function PledgeRow({ pledge, cumplido, noCumplido, disabled, onVote }: {
  pledge: Pledge; cumplido: number; noCumplido: number; disabled: boolean; onVote: (value: "cumplido" | "no-cumplido") => void;
}) {
  return (
    <li>
      <p><span className={styles.status}>{PLEDGE_STATUS[pledge.status]}</span></p>
      <p>{pledge.text}</p>
      <p className={styles.note}><a href={pledge.source}>Fuente</a></p>
      <div className={styles.pair}>
        <button type="button" disabled={disabled} onClick={() => onVote("cumplido")}>Lo veo cumplido · {cumplido}</button>
        <button type="button" disabled={disabled} onClick={() => onVote("no-cumplido")}>No lo veo · {noCumplido}</button>
      </div>
    </li>
  );
}
