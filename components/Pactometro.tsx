"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Hemicycle } from "@/components/Hemicycle";
import {
  BLOC_LABEL, DEFAULT_BLOC, PACTO_PATH, blocTotals, clearedSeats, governs, startingSeats, verdict, type Bloc,
} from "@/lib/pactometro";
import { MAJORITY, PORRA_PARTIES, TOTAL_SEATS, assigned } from "@/lib/porra";
import styles from "./Pactometro.module.css";

export function Pactometro({ headingLevel = 2 }: { headingLevel?: 1 | 2 }) {
  const [seats, setSeats] = useState(startingSeats);
  const [blocs, setBlocs] = useState<Record<string, Bloc>>({ ...DEFAULT_BLOC });
  const totals = useMemo(() => blocTotals(seats, blocs), [seats, blocs]);
  const total = assigned(seats);
  const left = TOTAL_SEATS - total;
  const Heading = headingLevel === 1 ? "h1" : "h2";

  function edit(id: string, value: number) {
    const next = Math.max(0, Math.min(TOTAL_SEATS, Math.floor(Number.isFinite(value) ? value : 0)));
    setSeats((prev) => {
      const others = assigned(prev) - (prev[id] ?? 0);
      return { ...prev, [id]: Math.min(next, TOTAL_SEATS - others) };
    });
  }

  return (
    <section className={styles.shell} id="pactometro" aria-labelledby="pacto-title">
      <div className="eyebrow">PACTÓMETRO · MAYORÍA EN {MAJORITY}</div>
      <Heading id="pacto-title" className={styles.title}>¿Puede gobernar <em>la izquierda o la derecha?</em></Heading>
      <p className={styles.lead}>
        Reparte los {TOTAL_SEATS} diputados. Cada partido empieza en un bloque y puedes moverlo. La suma se hace en tu móvil: no se guarda y no es un sondeo.
      </p>

      <div className={styles.verdict}>
        {(["izquierda", "derecha"] as const).map((bloc) => (
          <div key={bloc} className={`${styles.card} ${governs(totals[bloc]) ? styles.yes : ""}`}>
            <span>{BLOC_LABEL[bloc]}</span>
            <strong>{totals[bloc]}</strong>
            <small>{verdict(totals[bloc])}</small>
          </div>
        ))}
      </div>
      <div className={styles.bar} aria-hidden="true">
        <span className={styles.left} style={{ width: `${(totals.izquierda / TOTAL_SEATS) * 100}%` }} />
        <span className={styles.right} style={{ width: `${(totals.derecha / TOTAL_SEATS) * 100}%` }} />
        <i style={{ left: `${(MAJORITY / TOTAL_SEATS) * 100}%` }} />
      </div>

      <div className={styles.tools}>
        <span className={total === TOTAL_SEATS ? `${styles.counter} ${styles.ok}` : `${styles.counter} ${styles.warn}`}>{total} / {TOTAL_SEATS}</span>
        <button type="button" onClick={() => setSeats(startingSeats())}>Partir de 2023</button>
        <button type="button" onClick={() => setSeats(clearedSeats())}>Vaciar</button>
      </div>
      {left > 0 && <p className={styles.note}>{left === 1 ? "Falta 1 escaño por repartir." : `Faltan ${left} escaños por repartir.`} Quien no suma: {totals.fuera}.</p>}

      <Hemicycle
        label={total === TOTAL_SEATS ? "Tu escenario" : `Te quedan ${left}`}
        unassignedLabel="Sin repartir"
        unassigned={left}
        groups={PORRA_PARTIES.map((party) => ({ ...party, seats: seats[party.id] ?? 0 }))}
      />

      <ul className={styles.rows}>
        {PORRA_PARTIES.map((party) => {
          const bloc = blocs[party.id] ?? "fuera";
          const n = seats[party.id] ?? 0;
          return (
            <li key={party.id} style={{ ["--party" as string]: party.color }}>
              <span className={styles.swatch} aria-hidden="true" />
              <span className={styles.name}>{party.name}</span>
              <div className={styles.seats}>
                <button type="button" aria-label={`Quitar un escaño a ${party.name}`} onClick={() => edit(party.id, n - 1)} disabled={n === 0}>−</button>
                <input inputMode="numeric" aria-label={party.name} value={n} onChange={(e) => edit(party.id, Number(e.target.value.replace(/\D/g, "")))} />
                <button type="button" aria-label={`Añadir un escaño a ${party.name}`} onClick={() => edit(party.id, n + 1)} disabled={total >= TOTAL_SEATS}>+</button>
              </div>
              <div className={styles.bloc} role="group" aria-label={`Bloque de ${party.name}`}>
                {(["izquierda", "derecha", "fuera"] as const).map((option) => (
                  <button key={option} type="button" aria-pressed={bloc === option} onClick={() => setBlocs((prev) => ({ ...prev, [party.id]: option }))}>
                    {BLOC_LABEL[option]}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>
        De partida, la izquierda es PSOE, Frente Amplio, Podemos, ERC, EH Bildu y BNG. La derecha es PP, Vox, SALF y UPN.
        Junts, PNV, CC y Otros empiezan sin sumar: tócalos y pásalos al bloque que quieras.
        {headingLevel !== 1 && <> <Link href={PACTO_PATH}>Abrir el pactómetro en su página</Link>.</>}
      </p>
    </section>
  );
}
