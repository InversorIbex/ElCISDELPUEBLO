import test from "node:test";
import assert from "node:assert/strict";
import { newsWindowOpen, parseRss, selectHeadlines } from "../lib/news.ts";
import { inResultsWindow, scopeToRecuento } from "../lib/official-results.ts";

const RSS = `<?xml version="1.0"?>
<rss><channel>
  <item><title>Abren los colegios en las elecciones del 29-N</title><link>https://www.rtve.es/noticias/colegios</link><pubDate>Sun, 29 Nov 2026 08:00:00 GMT</pubDate><description>No guardar este texto.</description></item>
  <item><title><![CDATA[Un sondeo a pie de urna da ganador al PP]]></title><link>https://www.rtve.es/noticias/sondeo</link></item>
  <item><title>El tiempo en la costa</title><link>https://www.rtve.es/noticias/tiempo</link></item>
  <item><title>Abren los colegios en las elecciones del 29-N</title><link>https://www.rtve.es/noticias/colegios-2</link></item>
</channel></rss>`;

test("actualidad: solo titular y enlace, sin sondeos ni duplicados", () => {
  const parsed = parseRss(RSS, "Europa Press");
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0].source, "Europa Press");
  assert.equal(parsed[0].publishedAt, "2026-11-29T08:00:00.000Z");
  assert.ok(!JSON.stringify(parsed).includes("No guardar"));
  const shown = selectHeadlines(parsed);
  assert.deepEqual(shown.map((h) => h.title), ["Abren los colegios en las elecciones del 29-N", "El tiempo en la costa"]);
});

test("actualidad: la franja cierra a las 20:00 peninsulares", () => {
  assert.equal(newsWindowOpen(new Date("2026-11-29T18:59:00Z")), true);
  assert.equal(newsWindowOpen(new Date("2026-11-29T19:00:00Z")), false);
});

test("recuento oficial: el embargo no deja pasar escaños", () => {
  const hidden = scopeToRecuento({
    turnout: { pct: 60.5, advance_1_pct: 40, advance_2_pct: 55, ref: { election: "congreso-2023-07", advance_1_pct: 37, advance_2_pct: 52 } },
    results: [{ acronym: "PP", name: "PARTIDO POPULAR", family: "pp", votes: 100, pct: 40, seats: 140 }],
    totals: { valid: 250 },
    counted: { pct: 12 },
  }, { embargo: true, phase: "turnout" });
  assert.deepEqual(hidden.parties, []);
  assert.equal(hidden.scrutinized, null);
  assert.equal(hidden.turnout, 60.5);
  assert.equal(hidden.turnoutUpdates[0].pct2023, 37);
  assert.equal(hidden.via, "generales29n");
});

test("recuento oficial: PSC entra en el PSOE, Compromís en Otros, y el 100 % puede cerrar", () => {
  const live = scopeToRecuento({
    turnout: { pct: 70 },
    counted: { pct: 100 },
    totals: { valid: 1000 },
    results: [
      { acronym: "PSOE", name: "PARTIDO SOCIALISTA OBRERO ESPAÑOL", family: "psoe", votes: 300, pct: 30, seats: 100 },
      { acronym: "PSC", name: "PARTIT DELS SOCIALISTES DE CATALUNYA (PSC)", family: "psoe", votes: 100, pct: 10, seats: 20 },
      { acronym: "PP", name: "PARTIDO POPULAR", family: "pp", votes: 400, pct: 40, seats: 180 },
      { acronym: "COMPROMÍS", name: "COMPROMÍS", family: null, votes: 50, pct: 5, seats: 2 },
      { acronym: "VOX", name: "VOX", family: "vox", votes: 150, pct: 15, seats: 48 },
    ],
  }, { embargo: false, phase: "provisional_final", counted_pct: 100 });
  const byId = Object.fromEntries(live.parties.map((p) => [p.id, p]));
  assert.equal(byId.PSOE.seats, 120);
  assert.equal(byId.PSOE.votesPct, 40);
  assert.equal(byId.PP.seats, 180);
  assert.equal(byId.OTROS.seats, 2);
  assert.equal(byId.VOX.seats, 48);
  assert.equal(live.final, true);
  assert.equal(live.scrutinized, 100);
});

test("recuento oficial: la ventana de lectura es la tarde y la noche del 29-N", () => {
  assert.equal(inResultsWindow(new Date("2026-11-29T11:59:00Z")), false);
  assert.equal(inResultsWindow(new Date("2026-11-29T12:00:00Z")), true);
  assert.equal(inResultsWindow(new Date("2026-11-30T02:59:00Z")), true);
  assert.equal(inResultsWindow(new Date("2026-11-30T03:00:00Z")), false);
});
