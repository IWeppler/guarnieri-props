"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

/**
 * Inicio › Propiedades › ficha. Si se llegó desde una búsqueda, "Propiedades" vuelve
 * a esos mismos resultados (o al mapa), a la altura de esta propiedad.
 */
export function PropertyBreadcrumb({ id, title }: { id: string; title: string }) {
  return <Trail title={title} href={useCatalogHref(id)} />;
}

/** Versión sin la búsqueda de origen, para mostrar mientras carga. */
export function Trail({ title, href = "/propiedades" }: { title: string; href?: string }) {
  return (
    <Breadcrumb className="crumbs">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild><Link href="/">Inicio</Link></BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink asChild><Link href={href} replace={href !== "/propiedades"}>Propiedades</Link></BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem className="crumbs-current">
          <BreadcrumbPage>{title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function useCatalogHref(id: string) {
  const from = useSearchParams().get("desde");
  const catalog = from && /^\/propiedades(?:\?[^#]*)?$/.test(from) ? from : null;
  if (!catalog) return "/propiedades";
  const isMap = new URLSearchParams(catalog.split("?")[1]).get("vista") === "mapa";
  return catalog + "#" + (isMap ? "mapa" : "propiedad-" + id);
}
