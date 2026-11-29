import Link from "next/link";
import { ActualidadList } from "./ActualidadList";
import { getHeadlines } from "@/lib/server/news-feed";
import { newsWindowOpen } from "@/lib/news";
import styles from "./Actualidad.module.css";

/** Titulares hasta las 20:00. En portada no ocupa sitio si el canal no responde. */
export async function Actualidad({ page = false }: { page?: boolean }) {
  const open = newsWindowOpen();
  const items = open ? await getHeadlines() : [];
  if (!page && (!open || items.length === 0)) return null;
  const Heading = page ? "h1" : "h2";
  return (
    <section className={styles.shell} id="actualidad" aria-labelledby="actualidad-title">
      <div className={styles.head}>
        <div>
          <div className="eyebrow">JORNADA ELECTORAL · HASTA LAS 20:00 · EUROPA PRESS</div>
          <Heading id="actualidad-title" className={styles.title}>
            {open ? <>Última hora <em>del 29-N.</em></> : <>La última hora ya cerró.</>}
          </Heading>
          <p className={styles.lead}>
            {open
              ? "Titular y enlace a la noticia original en Europa Press. No copiamos el texto. Los sondeos no se publican hasta las 21:00, cuando cierran todos los colegios."
              : "A las 20:00 cerraron los colegios en la Península. El recuento oficial entra en portada a las 21:00, cuando cierra Canarias."}
          </p>
        </div>
        {!page && <Link className="text-link" href="/actualidad">Ver la última hora ↗</Link>}
      </div>
      {open && items.length > 0 && <ActualidadList initial={items} />}
      {open && items.length === 0 && <p className={styles.note}>Ahora mismo el canal de Europa Press no responde. La página se vuelve a intentar sola.</p>}
      {!open && <p className={styles.note}><Link href="/noche-electoral">Ir al recuento en directo ↗</Link></p>}
      <p className={styles.note}>Fuente: canal RSS de Europa Press. © Europa Press. Se renueva cada 5 minutos. Cada titular abre la pieza en su web.</p>
    </section>
  );
}
