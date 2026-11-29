import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Actualidad } from "@/components/Actualidad";
import { getHeadlines } from "@/lib/server/news-feed";
import { newsWindowOpen } from "@/lib/news";
import { breadcrumbLd, faqLd } from "@/lib/seo";

const PATH = "/actualidad";

export const metadata: Metadata = {
  title: "Última hora de las elecciones generales del 29-N",
  description:
    "Titulares de la jornada electoral del 29 de noviembre de 2026, con enlace a la noticia original en Europa Press. Sin sondeos: la ley prohíbe publicarlos hasta el cierre de los colegios, a las 21:00.",
  keywords: [
    "última hora elecciones 29N", "elecciones generales 2026 última hora", "elecciones 29 noviembre",
    "participación elecciones 2026", "colegios electorales 20:00", "jornada electoral",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    type: "website",
    url: PATH,
    title: "Última hora del 29-N · El Pueblo Opina",
    description: "Titulares de Europa Press sobre la jornada electoral. El recuento oficial empieza a las 21:00.",
  },
};

const FAQ = [
  ["¿Publicáis sondeos el día de las elecciones?", "No. Hasta las 21:00 (hora peninsular), cuando cierra el último colegio en Canarias, no publicamos porcentajes ni estimaciones de voto. Un cambio de nombre no convierte un sondeo en otra cosa."],
  ["¿De dónde salen estos titulares?", "Del canal RSS público de Europa Press. Mostramos el titular y el enlace. La noticia se lee en Europa Press; no reproducimos su texto."],
  ["¿Hasta qué hora está esta sección?", "Hasta las 20:00, cuando cierran los colegios en la Península. A las 21:00 la portada pasa al recuento oficial."],
  ["¿Cuándo empiezan los resultados?", "A las 21:00 (hora peninsular). Los escaños salen del escrutinio provisional del Ministerio del Interior."],
] as const;

export default async function Page() {
  const items = newsWindowOpen() ? await getHeadlines() : [];
  const listLd = {
    "@type": "ItemList",
    name: "Última hora de las elecciones generales del 29 de noviembre de 2026",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.title, url: item.url })),
  };
  return (
    <>
      <JsonLd nodes={[breadcrumbLd([{ name: "Inicio", path: "/" }, { name: "Última hora", path: PATH }]), faqLd(FAQ), listLd]} />
      <Actualidad page />
      <section className="page-section">
        <div className="eyebrow">PREGUNTAS DE LA JORNADA</div>
        <h2>Qué puedes consultar hoy</h2>
        <div className="faq-list">
          {FAQ.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
        <p>El recuento, cuando abra, está en <Link href="/noche-electoral">resultados en directo</Link>.</p>
      </section>
    </>
  );
}
