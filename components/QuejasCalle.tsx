"use client";
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { CALLE_CATEGORIES, type CalleCategory } from "@/lib/calle";
import { displayName } from "@/lib/territories";
import styles from "./Plaza.module.css";

type Hit = { code: string; name: string; provinceCode: string };
type Complaint = {
  id: string; municipality: string; province: string; categoryLabel: string; body: string; alias: string; createdAt: string;
};
type TurnstileApi = { render: (el: HTMLElement, options: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void };
declare global { interface Window { turnstile?: TurnstileApi } }

const ERRORS: Record<string, string> = {
  INVALID_COMPLAINT: "Revisa el municipio, el tipo y el texto: entre 20 y 600 caracteres, sin enlaces.",
  CONSENT_REQUIRED: "Hace falta aceptar que la queja se publique.",
  CHALLENGE_INVALID: "No se ha superado la comprobación antirobots. Inténtalo de nuevo.",
  SESSION_REQUIRED: "No se pudo preparar la sesión. Recarga la página.",
  IP_WINDOW_LIMIT: "Desde esta conexión ya se han publicado varias quejas en la última hora.",
  VOTE_CLOSED: "La recogida todavía no está abierta en el servidor.",
  TEMPORARILY_UNAVAILABLE: "No se ha guardado. Inténtalo de nuevo.",
};

export function QuejasCalle() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [place, setPlace] = useState<Hit | null>(null);
  const [category, setCategory] = useState<CalleCategory>("bache");
  const [body, setBody] = useState("");
  const [alias, setAlias] = useState("");
  const [consent, setConsent] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [siteKey, setSiteKey] = useState<string | undefined>();
  const [token, setToken] = useState("");
  const [scriptReady, setScriptReady] = useState(false);
  const [rows, setRows] = useState<Complaint[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    fetch("/api/participaciones", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { setEnabled(Boolean(s?.enabled)); setSiteKey(s?.enabled ? s.siteKey : undefined); })
      .catch(() => {});
  }, []);
  useEffect(() => {
    const code = place?.code ? `?municipio=${place.code}` : "";
    fetch(`/api/quejas${code}`, { cache: "no-store" })
      .then((r) => r.json() as Promise<{ complaints?: Complaint[] }>)
      .then((d) => setRows(d.complaints ?? []))
      .catch(() => {});
  }, [place?.code, msg]);
  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const t = setTimeout(() => {
      fetch(`/api/territorios?q=${encodeURIComponent(q)}`)
        .then((r) => r.json() as Promise<{ municipalities?: Hit[] }>)
        .then((d) => setHits(d.municipalities ?? []))
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    if (!enabled || !siteKey || !scriptReady || !widgetRef.current || !window.turnstile || widgetId.current) return;
    widgetId.current = window.turnstile.render(widgetRef.current, {
      sitekey: siteKey, action: "queja",
      callback: (v: string) => setToken(v),
      "expired-callback": () => setToken(""),
      "error-callback": () => setToken(""),
    });
  }, [enabled, siteKey, scriptReady]);
  useEffect(() => () => {
    if (widgetId.current && window.turnstile) { window.turnstile.remove(widgetId.current); widgetId.current = null; }
  }, []);

  async function submit() {
    if (!place || !consent || !token || busy || body.trim().length < 20) return;
    setBusy(true); setError(""); setMsg("");
    try {
      const r = await fetch("/api/quejas", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "x-vote-request": "1" },
        body: JSON.stringify({ municipalityCode: place.code, category, body, alias, turnstileToken: token, explicitConsent: true }),
      });
      const d = await r.json() as { recorded?: boolean; code?: string };
      if (r.ok && d.recorded) {
        setMsg("Hecho: la queja está publicada en tu municipio.");
        setBody(""); setConsent(false); setToken("");
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
      } else setError(ERRORS[d.code ?? ""] ?? "No se ha guardado la queja.");
    } catch {
      setError("No se ha guardado la queja. Comprueba la conexión.");
    } finally { setBusy(false); }
  }

  return (
    <section className={styles.shell} id="quejas" aria-labelledby="quejas-title">
      <div className="eyebrow">LA CALLE · QUEJA VECINAL</div>
      <h1 id="quejas-title" className={styles.title}>¿Qué falla en <em>tu municipio?</em></h1>
      <p className={styles.lead}>
        Elige el pueblo o la ciudad, el tipo de desperfecto y cuéntalo. Son las mismas categorías de la queja vecinal. No es un parte del ayuntamiento.
      </p>
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <label className={styles.field}>
          <span>Municipio</span>
          <input value={place ? displayName(place.name) : q} onChange={(e) => { setPlace(null); setQ(e.target.value); }} placeholder="Escribe el nombre" autoComplete="off" />
        </label>
        {!place && hits.length > 0 && (
          <ul className={styles.hits}>
            {hits.map((hit) => (
              <li key={hit.code}><button type="button" onClick={() => { setPlace(hit); setHits([]); }}>{displayName(hit.name)}</button></li>
            ))}
          </ul>
        )}
        <label className={styles.field}>
          <span>Tipo</span>
          <select value={category} onChange={(e) => setCategory(e.target.value as CalleCategory)}>
            {Object.entries(CALLE_CATEGORIES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>Qué pasa</span>
          <textarea value={body} maxLength={600} onChange={(e) => setBody(e.target.value)} placeholder="Dónde está y desde cuándo. Sin enlaces." />
        </label>
        <label className={styles.field}>
          <span>Firma, si quieres</span>
          <input value={alias} maxLength={24} onChange={(e) => setAlias(e.target.value)} placeholder="Si lo dejas vacío, sale como Vecino" autoComplete="nickname" />
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Acepto que el texto, el municipio y la firma se publiquen en esta página. No pongas nombres de otras personas ni tu dirección exacta.</span>
        </label>
        {enabled && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={() => setScriptReady(true)} />}
        <div ref={widgetRef} />
        <button className="button" type="submit" disabled={!enabled || !place || !consent || !token || busy || body.trim().length < 20}>
          {busy ? "Publicando…" : "Publicar la queja"}
        </button>
        {!enabled && <p className={styles.note}>El formulario se ve, pero el servidor todavía no guarda quejas.</p>}
        {msg && <p className={styles.ok} role="status">{msg}</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </form>
      <h2 className={styles.title} style={{ fontSize: 28 }}>{place ? `En ${displayName(place.name)}` : "Últimas quejas"}</h2>
      {rows.length === 0 ? <p className={styles.note}>Todavía no hay quejas{place ? ` en ${displayName(place.name)}` : ""}.</p> : (
        <ul className={styles.list}>
          {rows.map((row) => (
            <li key={row.id}>
              <p className={styles.meta}>{row.categoryLabel} · {row.municipality}{row.province ? ` · ${row.province}` : ""} · {row.alias}</p>
              <p>{row.body}</p>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.note}>El mapa y las fotos siguen fuera de esta página. Aquí el parte es el texto y el municipio.</p>
    </section>
  );
}
