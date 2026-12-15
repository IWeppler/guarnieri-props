"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeftIcon } from "@/app/components/icons";

export function BackToResults({ id }: { id: string }) {
  const params = useSearchParams();
  const from = params.get("desde");
  const catalog = from && /^\/propiedades(?:\?[^#]*)?$/.test(from) ? from : null;
  const isMap = catalog && new URLSearchParams(catalog.split("?")[1]).get("vista") === "mapa";
  const target = isMap ? "mapa" : "propiedad-" + id;
  return (
    <Link href={catalog ? catalog + "#" + target : "/propiedades"} replace={Boolean(catalog)}>
      <ChevronLeftIcon size={16} aria-hidden="true" />
      {catalog ? (isMap ? "Volver al mapa" : "Volver a los resultados") : "Ver todas las propiedades"}
    </Link>
  );
}
