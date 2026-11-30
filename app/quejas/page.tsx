import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { QuejasCalle } from "@/components/QuejasCalle";
import { CALLE_CATEGORIES, QUEJAS_PATH } from "@/lib/calle";
import { breadcrumbLd, faqLd } from "@/lib/seo";

const TITLE = "Quejas vecinales: cuenta lo que falla en tu municipio";
const DESCRIPTION = "Apunta un desperfecto de tu calle —bache, farola, basura, acera— en tu municipio. Mismas categorías de la queja vecinal. Voluntario: no es un parte oficial del ayuntamiento.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["quejas vecinales", "quejas vecinales España", "quejas del barrio", "bache en mi calle", "farola rota", "incidencias en la vía pública", "desperfectos del barrio"],
  alternates: { canonical: QUEJAS_PATH },
  openGraph: { type: "website", url: QUEJAS_PATH, title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${TITLE} · El Pueblo Opina`, description: DESCRIPTION },
};

const FAQ = [
  ["¿La queja llega al ayuntamiento?", "No. Se publica en esta página para que la vea quien entre. No es un parte oficial ni sustituye al aviso del ayuntamiento."],
  ["¿Qué se puede contar?", "Un desperfecto de la calle: calzada, acera, farola, basura, alcantarilla, señal, parque u otra cosa del municipio. Sin nombres de otras personas ni la dirección exacta de una casa."],
  ["¿Dónde está el mapa?", "En esta web el parte es el texto y el municipio. El mapa y las fotos no se publican aquí."],
] as const;

export default function Page() {
  return (
    <>
      <JsonLd nodes={[
        breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Quejas vecinales", path: QUEJAS_PATH }]),
        faqLd(FAQ),
        {
          "@type": "ItemList",
          name: "Tipos de queja vecinal",
          itemListElement: Object.values(CALLE_CATEGORIES).map((name, i) => ({ "@type": "ListItem", position: i + 1, name })),
        },
      ]} />
      <QuejasCalle />
    </>
  );
}
