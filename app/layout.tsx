import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { JsonLd } from "@/components/JsonLd";
import { KEYWORDS, SITE_NAME, SITE_URL, organizationLd, websiteLd } from "@/lib/seo";
import { QUEJAS_PATH } from "@/lib/calle";
import { GOBIERNO_PATH } from "@/lib/gobierno";
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: "Quejas vecinales: cuenta lo que falla en tu municipio · El Pueblo Opina",
    template: "%s · El Pueblo Opina",
  },
  description:
    "Apunta un desperfecto de tu calle —bache, farola, basura, acera— en tu municipio. Voluntario: no es un parte oficial del ayuntamiento.",
  keywords: KEYWORDS,
  alternates: { canonical: "/", languages: { "es-ES": "/" } },
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: "/",
    siteName: SITE_NAME,
    title: "Quejas vecinales: cuenta lo que falla en tu municipio",
    description: "Bache, farola, basura o acera en tu municipio. Voluntario: no es un parte oficial del ayuntamiento.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Quejas vecinales: cuenta lo que falla en tu municipio · El Pueblo Opina",
    description: "Bache, farola, basura o acera en tu municipio. Voluntario: no es un parte oficial del ayuntamiento.",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
  category: "Quejas vecinales",
  formatDetection: { telephone: false },
};
export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <JsonLd nodes={[organizationLd, websiteLd]} />
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        <div className="devbar">
          QUEJAS VECINALES <span>· Voluntario, no es un parte del ayuntamiento</span>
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
          </nav>
          <Link className="button small" href={QUEJAS_PATH}>
            Queja vecinal <span>↗</span>
          </Link>
        </header>
        <main id="contenido">{children}</main>
        <footer>
          <div className="footer-top">
            <Link className="wordmark" href="/">
              EL PUEBLO OPINA<span>Un espacio para escuchar.</span>
            </Link>
            <div>
              <Link href="/quejas">Quejas de tu calle ↗</Link>
              <p>
                <Link href="/gobierno">El gobierno, día a día ↗</Link>
              </p>
              <p>
                <Link href="/privacidad">Privacidad ↗</Link>
              </p>
              <p>
                <Link href="/ayuda">Preguntas frecuentes ↗</Link>
              </p>
              <p>
                <Link href="/contacto">Contacto ↗</Link>
              </p>
              <p>
                <Link href="/aviso-legal">Aviso legal ↗</Link>
              </p>
            </div>
          </div>
          <p>
            Las quejas son voluntarias. No son un parte del ayuntamiento ni
            llegan solas al consistorio, y no constituyen una muestra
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
