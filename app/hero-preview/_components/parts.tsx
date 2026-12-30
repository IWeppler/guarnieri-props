import Image from "next/image";
import { SearchForm } from "@/features/catalog/search-form";
import type { LocationOption } from "@/features/catalog/location-combobox";

/** Foto decorativa de la composición. El contenedor define el tamaño. */
export function HeroPhoto({ src, sizes, className = "", preload = true }: {
  src: string | null; sizes: string; className?: string; preload?: boolean;
}) {
  return (
    <div className={"hp-photo " + className}>
      {src && <Image src={src} alt="" fill sizes={sizes} preload={preload} />}
    </div>
  );
}

/** El buscador real del sitio; cada variante solo cambia su forma desde CSS. */
export function HeroSearch({ locations, shape = "bar" }: { locations: LocationOption[]; shape?: "bar" | "large" | "stack" | "line" }) {
  return (
    <div className={"hp-search hp-search-" + shape}>
      <SearchForm locations={locations} />
    </div>
  );
}
