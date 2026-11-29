import test from "node:test";
import assert from "node:assert/strict";
import { MAJORITY, PORRA_PARTIES, RESULT_2023, TOTAL_SEATS } from "../lib/porra.ts";
import { DEFAULT_BLOC, blocTotals, governs, verdict } from "../lib/pactometro.ts";

test("pactómetro: el reparto de 2023 suma 350 y ningún bloque llega solo a 176", () => {
  for (const party of PORRA_PARTIES) assert.ok(DEFAULT_BLOC[party.id], party.id);
  const totals = blocTotals(RESULT_2023, DEFAULT_BLOC);
  assert.equal(totals.izquierda + totals.derecha + totals.fuera, TOTAL_SEATS);
  assert.equal(governs(totals.izquierda), false);
  assert.equal(governs(totals.derecha), false);
  assert.equal(governs(MAJORITY), true);
  assert.equal(governs(MAJORITY - 1), false);
  assert.match(verdict(MAJORITY), /Suma mayoría/);
  assert.match(verdict(MAJORITY - 1), /Le faltan 1/);
});
