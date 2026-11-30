import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { GobiernoDia } from "@/components/GobiernoDia";
import { GOBIERNO_PATH } from "@/lib/gobierno";
import { breadcrumbLd, faqLd } from "@/lib/seo";

const TITLE = "El gobierno, día a día: un voto, las medidas y el programa";
const DESCRIPTION = "Cuando haya gobierno, un voto al día sobre su gestión, una nota y un sí o un no a cada medida. El programa se marca como cumplido o pendiente. Voluntario y no representativo.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["valoración del gobierno", "voto diario al gobierno", "programa electoral cumplido", "promesas electorales cumplidas", "medidas del gobierno", "gestión del gobierno", "seguimiento del programa electoral"],
  alternates: { canonical: GOBIERNO_PATH },
  openGraph: { type: "website", url: GOBIERNO_PATH, title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${TITLE} · El Pueblo Opina`, description: DESCRIPTION },
};

const FAQ = [
  ["¿Cuándo se puede votar?", "El voto diario, el de las medidas y el del programa se abren el día en que haya gobierno. Hasta entonces la página enseña cómo será, sin medias ni notas."],
  ["¿Cuántas veces se vota?", "Una vez al día y por navegador la gestión. Una vez cada medida y una vez cada punto del programa."],
  ["¿De dónde sale el programa?", "Del texto publicado por el gobierno, frase a frase y con enlace a la fuente. No se inventan promesas. La marca de cumplido del fichero es editorial; al lado está lo que ve quien entra."],
] as const;

export default function Page() {
  return (
    <>
      <JsonLd nodes={[breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "El gobierno", path: GOBIERNO_PATH }]), faqLd(FAQ)]} />
      <GobiernoDia />
    </>
  );
}
