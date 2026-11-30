import type { Metadata } from "next";
import { QuejasCalle } from "@/components/QuejasCalle";

const TITLE = "Quejas vecinales: cuenta lo que falla en tu municipio";
const DESCRIPTION = "Apunta un desperfecto de tu calle —bache, farola, basura, acera— en tu municipio. Voluntario: no es un parte oficial del ayuntamiento.";

export const metadata: Metadata = {
  title: { absolute: `${TITLE} · El Pueblo Opina` },
  description: DESCRIPTION,
  keywords: ["quejas vecinales", "quejas del barrio", "bache en mi calle", "farola rota", "incidencias en la vía pública", "desperfectos del barrio"],
  openGraph: { type: "website", url: "/", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${TITLE} · El Pueblo Opina`, description: DESCRIPTION },
};

export default function Home() {
  return (
    <>
      <QuejasCalle />
    </>
  );
}
