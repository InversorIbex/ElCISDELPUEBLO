import Link from "next/link";
import { QUEJAS_PATH } from "@/lib/calle";
import { GOBIERNO_PATH } from "@/lib/gobierno";
import styles from "./Plaza.module.css";

export function PlazaHome() {
  return (
    <section className={styles.shell} aria-labelledby="plaza-title">
      <div className="eyebrow">DESPUÉS DEL 29-N · EL PUEBLO SIGUE OPINANDO</div>
      <h1 id="plaza-title" className={styles.title}>Tu calle y <em>el gobierno</em>, en la misma página.</h1>
      <p className={styles.lead}>
        Un desperfecto del municipio, por un lado. Por el otro, cuando haya gobierno, un voto al día sobre su gestión, sus medidas y si el programa se va cumpliendo. Las dos son voluntarias y no son una muestra oficial.
      </p>
      <div className={styles.doors}>
        <Link className={styles.door} href={QUEJAS_PATH}>
          <span>La calle</span>
          <strong>Queja vecinal</strong>
          <small>Bache, farola, basura, acera. El parte queda en tu municipio.</small>
        </Link>
        <Link className={styles.door} href={GOBIERNO_PATH}>
          <span>El país</span>
          <strong>El gobierno, día a día</strong>
          <small>Un voto cada día, las medidas y el programa: cumplido o pendiente.</small>
        </Link>
      </div>
    </section>
  );
}
