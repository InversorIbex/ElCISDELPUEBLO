import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { Pactometro } from "@/components/Pactometro";
import { PACTO_PATH } from "@/lib/pactometro";
import { MAJORITY, TOTAL_SEATS } from "@/lib/porra";
import { breadcrumbLd, faqLd } from "@/lib/seo";

const TITLE = "Pactómetro elecciones 2026: ¿suman la izquierda o la derecha?";
const DESCRIPTION =
  "Reparte los 350 diputados del Congreso del 29-N y mira si la izquierda o la derecha llegan a los 176. Mueve cada partido de bloque. No es un sondeo: el cálculo se hace en tu móvil y no se guarda.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "pactómetro elecciones 2026", "pactómetro congreso", "mayoría absoluta 176",
    "puede gobernar la izquierda", "puede gobernar la derecha", "escaños PP PSOE Vox",
    "pactos elecciones generales 2026",
  ],
  alternates: { canonical: PACTO_PATH },
  openGraph: {
    type: "website",
    url: PACTO_PATH,
    title: TITLE,
    description: "Asigna los 350 escaños y comprueba si un bloque llega a 176. Los partidos se mueven. No se guarda y no es un sondeo.",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const FAQ = [
  ["¿Qué es el pactómetro?", `Una calculadora para repartir los ${TOTAL_SEATS} escaños del Congreso y ver si la izquierda o la derecha llegan a ${MAJORITY}. El escenario se calcula en tu móvil: no se guarda y no es un sondeo.`],
  ["¿Cuántos diputados hacen falta para gobernar?", `${MAJORITY} de ${TOTAL_SEATS}, la mayoría absoluta del Congreso.`],
  ["¿Qué partidos van en cada bloque?", "De partida, la izquierda es PSOE, Frente Amplio, Podemos, ERC, EH Bildu y BNG. La derecha es PP, Vox, SALF y UPN. Junts, PNV, CC y Otros empiezan sin sumar. Puedes mover cualquier partido."],
] as const;

export default function Page() {
  return (
    <>
      <JsonLd nodes={[
        breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Pactómetro", path: PACTO_PATH }]),
        faqLd(FAQ),
      ]} />
      <Pactometro headingLevel={1} />
    </>
  );
}
