/**
 * Pactómetro: el visitante reparte escaños y los mete en un bloque.
 * No se guarda nada y no es un sondeo. El bloque de partida es editorial:
 * Junts, PNV, CC y Otros empiezan fuera porque pactan a un lado y a otro.
 */
import { MAJORITY, PORRA_PARTIES, RESULT_2023, TOTAL_SEATS, emptyPrediction, type Prediction } from "./porra.ts";

export const PACTO_PATH = "/pactometro";
export type Bloc = "izquierda" | "derecha" | "fuera";

export const DEFAULT_BLOC: Record<string, Bloc> = {
  PODEMOS: "izquierda", FA: "izquierda", BILDU: "izquierda", BNG: "izquierda", ERC: "izquierda", PSOE: "izquierda",
  JUNTS: "fuera", PNV: "fuera", CC: "fuera", OTROS: "fuera",
  UPN: "derecha", PP: "derecha", SALF: "derecha", VOX: "derecha",
};

export const BLOC_LABEL: Record<Bloc, string> = {
  izquierda: "Izquierda",
  derecha: "Derecha",
  fuera: "No suma",
};

export function blocTotals(seats: Prediction, blocs: Readonly<Record<string, Bloc>> = DEFAULT_BLOC) {
  const out: Record<Bloc, number> = { izquierda: 0, derecha: 0, fuera: 0 };
  for (const party of PORRA_PARTIES) out[blocs[party.id] ?? "fuera"] += seats[party.id] ?? 0;
  return out;
}

export const governs = (seats: number) => seats >= MAJORITY;
export const startingSeats = (): Prediction => ({ ...RESULT_2023 });
export const clearedSeats = (): Prediction => emptyPrediction();

export function verdict(seats: number) {
  if (governs(seats)) return `Suma mayoría: ${seats} de ${TOTAL_SEATS}.`;
  return `Le faltan ${MAJORITY - seats} para los ${MAJORITY}.`;
}
