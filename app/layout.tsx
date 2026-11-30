import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { isLiveVoteConfigured } from "@/lib/server/live-vote-configuration";
import { LiveVotersCount } from "@/components/LiveResults";
import { JsonLd } from "@/components/JsonLd";
import { KEYWORDS, SITE_NAME, SITE_URL, electionEventLd, organizationLd, websiteLd } from "@/lib/seo";
import { BLACKOUT_END } from "@/lib/electoral-blackout";
import { PORRA_PATH, isPorraOpen } from "@/lib/porra";
import { PACTO_PATH } from "@/lib/pactometro";
import { QUEJAS_PATH } from "@/lib/calle";
import { GOBIERNO_PATH } from "@/lib/gobierno";
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "Quejas de tu calle y el gobierno, día a día · El Pueblo Opina",
    template: "%s · El Pueblo Opina",
  },
  description:
    "Quejas vecinales de tu municipio y seguimiento del gobierno: un voto al día, las medidas y el programa. El recuento de las elecciones del 29-N sigue publicado. Voluntario y no representativo.",
  keywords: KEYWORDS,
  alternates: { canonical: "/", languages: { "es-ES": "/" } },
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: "/",
    siteName: SITE_NAME,
    title: "Quejas de tu calle y el gobierno, día a día",
    description: "Desperfectos de tu municipio y seguimiento del gobierno. El recuento del 29-N sigue en la web.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Quejas de tu calle y el gobierno, día a día · El Pueblo Opina",
    description: "Quejas vecinales y seguimiento del gobierno. Voluntario y no representativo. El recuento del 29-N sigue publicado.",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  category: "politics",
  formatDetection: { telephone: false },
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const recount = Date.now() >= BLACKOUT_END.getTime();
  const porraOpen = isPorraOpen();
  const ctaHref = recount ? QUEJAS_PATH : porraOpen ? PORRA_PATH : PACTO_PATH;
  const ctaLabel = recount ? "Queja vecinal" : porraOpen ? "Haz tu porra" : "Pactómetro";
  return (
    <html lang="es">
      <body>
        <JsonLd nodes={[organizationLd, websiteLd, electionEventLd]} />
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        <div className="devbar">
          {isLiveVoteConfigured() ? (
            <>SONDEO CIUDADANO ABIERTO{" "}<span>· Voluntario, no oficial ni representativo</span></>
          ) : (
            <>EDICIÓN PÚBLICA INFORMATIVA{" "}<span>· Sin recogida de respuestas políticas</span></>
          )}
          <LiveVotersCount />
        </div>
        <header>
          <Link
            className="brand"
            href="/"
            aria-label="El Pueblo Opina, inicio"
          >
            <span className="brand-icon" aria-hidden="true">◉</span>
            <span>
              EL PUEBLO <small>OPINA</small>
            </span>
          </Link>
          <nav aria-label="Navegación principal">
            <Link href="/">Inicio</Link>
            <Link href={QUEJAS_PATH}>Quejas</Link>
            <Link href={GOBIERNO_PATH}>El gobierno</Link>
            <Link href="/actualidad">Última hora</Link>
            <Link href="/porra-elecciones-2026">Porra 29-N</Link>
            <Link href="/pactometro">Pactómetro</Link>
            <Link href="/noche-electoral">Recuento en directo</Link>
            <Link href="/cuanto-vale-mi-voto">Tu voto</Link>
            <Link href="/mi-papeleta">Tu papeleta</Link>
            <Link href="/brujula-electoral">Brújula</Link>
            <Link href="/encuesta-elecciones-generales-2026">Encuesta 2026</Link>
            <Link href="/partidos">Partidos</Link>
          </nav>
          <Link className="button small" href={ctaHref}>
            {ctaLabel} <span>↗</span>
          </Link>
        </header>
        <main id="contenido">{children}</main>
        <footer>
          <div className="footer-top">
            <Link className="wordmark" href="/">
              EL PUEBLO OPINA<span>Un espacio para escuchar.</span>
            </Link>
            <div>
              <Link href="/metodologia">Metodología y transparencia ↗</Link>
              <p>
                <Link href="/quejas">Quejas de tu calle ↗</Link>
              </p>
              <p>
                <Link href="/gobierno">El gobierno, día a día ↗</Link>
              </p>
              <p>
                <Link href="/actualidad">Última hora del 29-N ↗</Link>
              </p>
              <p>
                <Link href="/noche-electoral">Resultados elecciones 2026 en directo ↗</Link>
              </p>
              <p>
                <Link href="/pactometro">Pactómetro: ¿suma la izquierda o la derecha? ↗</Link>
              </p>
              <p>
                <Link href="/encuesta-elecciones-generales-2026">Encuesta elecciones generales 2026 ↗</Link>
              </p>
              <p>
                <Link href="/partidos">Partidos políticos 2026 ↗</Link>
              </p>
              <p>
                <Link href="/simulador">Simulador de escaños D&apos;Hondt ↗</Link>
              </p>
              <p>
                <Link href="/candidaturas">Candidaturas por provincia ↗</Link>
              </p>
              <p>
                <Link href="/resultados">Resultados del sondeo ↗</Link>
              </p>
              <p>
                <Link href="/quien-gano-el-debate">¿Quién ganó el debate? ↗</Link>
              </p>
              <p>
                <Link href="/mapa">Explorador territorial ↗</Link>
              </p>
              <p>
                <Link href="/preguntas">Preguntas del pueblo ↗</Link>
              </p>
              <p>
                <Link href="/fuentes">
                  Fuentes y trazabilidad del catálogo ↗
                </Link>
              </p>
              <p>
                <Link href="/privacidad">
                  Privacidad y control de tu respuesta ↗
                </Link>
              </p>
              <p>
                <Link href="/ayuda">Preguntas frecuentes ↗</Link>
              </p>
              <p>
                <Link href="/contacto">Contacto y correcciones ↗</Link>
              </p>
              <p>
                <Link href="/aviso-legal">Aviso legal ↗</Link>
              </p>
            </div>
          </div>
          <p>
            Esta plataforma es independiente y no está vinculada al Centro de
            Investigaciones Sociológicas, al Gobierno de España ni a ningún
            organismo electoral. Sus resultados provienen de la participación
            voluntaria de internautas y no constituyen una muestra
            estadísticamente representativa.
          </p>
          <div className="footer-bottom">
            <span>Edición informativa · Catálogo INE 2026</span>
            <span>Sin geolocalización · Sin analítica de terceros</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
