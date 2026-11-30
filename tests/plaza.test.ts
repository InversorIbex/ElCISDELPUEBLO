import test from "node:test";
import assert from "node:assert/strict";
import { CALLE_CATEGORIES, parseComplaint } from "../lib/calle.ts";
import { governmentOpen, isGrade, madridDay, readMeasures, readPledges } from "../lib/gobierno.ts";

test("queja: exige municipio real, categoría conocida y un texto sin enlaces", () => {
  assert.equal(CALLE_CATEGORIES.bache, "Calzada o bache");
  assert.equal(parseComplaint({
    municipalityCode: "00000", category: "bache", body: "Hay un socavón enorme en la calle Mayor desde hace semanas.", alias: "",
  }), null);
  assert.equal(parseComplaint({
    municipalityCode: "28079", category: "bache", body: "Mira https://ejemplo.test", alias: "",
  }), null);
  const ok = parseComplaint({
    municipalityCode: "28079",
    category: "farola",
    body: "La farola de la esquina lleva tres noches apagada y la acera queda a oscuras.",
    alias: "La del quinto",
  });
  assert.equal(ok?.category, "farola");
  assert.equal(ok?.alias, "La del quinto");
  assert.equal(ok?.municipalityCode, "28079");
});

test("gobierno: el día es el de Madrid y el voto sigue cerrado hasta que haya gobierno", () => {
  assert.equal(madridDay(new Date("2026-11-30T22:30:00Z")), "2026-11-30");
  assert.equal(madridDay(new Date("2026-11-30T23:30:00Z")), "2026-12-01");
  assert.equal(governmentOpen(new Date("2026-11-30T18:00:00Z")), false);
  assert.equal(isGrade(3), true);
  assert.equal(isGrade(0), false);
});

test("gobierno: una promesa o una medida mal escrita no entra en la lista", () => {
  assert.deepEqual(readPledges([]), []);
  assert.equal(readPledges([{ id: "x", area: "Vivienda", text: "corta", source: "https://boe.es/x", status: "pendiente" }]).length, 0);
  const pledges = readPledges([{
    id: "vivienda-alquiler",
    area: "Vivienda",
    text: "Tope al precio del alquiler en zonas tensionadas durante la legislatura.",
    source: "https://www.boe.es/diario_boe/ejemplo",
    status: "pendiente",
  }]);
  assert.equal(pledges.length, 1);
  assert.equal(readMeasures([{ id: "mala", date: "ayer", title: "12345678", summary: "123456789012", source: "https://boe.es" }]).length, 0);
});
