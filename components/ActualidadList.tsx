"use client";
import { useEffect, useState } from "react";
import type { Headline } from "@/lib/news";

const time = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

export function ActualidadList({ initial }: { initial: Headline[] }) {
  const [items, setItems] = useState(initial);
  useEffect(() => {
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/actualidad", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { open?: boolean; items?: Headline[] } | null) => {
          if (d?.open && Array.isArray(d.items) && d.items.length) setItems(d.items);
        })
        .catch(() => {});
    };
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, []);
  return (
    <ol>
      {items.map((item) => (
        <li key={item.url}>
          <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>
          <small>
            {item.source}
            {item.publishedAt ? ` · ${time.format(new Date(item.publishedAt))}` : ""}
          </small>
        </li>
      ))}
    </ol>
  );
}
