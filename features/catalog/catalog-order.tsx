"use client";

import { useRouter } from "next/navigation";
import { SelectField } from "@/components/select-field";
import type { CatalogFilters } from "./data";

const orderOptions = [
  { value: "destacadas", label: "Destacadas" },
  { value: "recientes", label: "Más recientes" },
  { value: "menor", label: "Menor precio" },
  { value: "mayor", label: "Mayor precio" },
];

export function CatalogOrder({ order }: { order: CatalogFilters["order"] }) {
  const router = useRouter();
  return (
    <SelectField label="Ordenar por" className="catalog-order" options={orderOptions}
      value={order ?? "destacadas"} onValueChange={(value) => {
        const params = new URLSearchParams(window.location.search);
        if (value === "destacadas") params.delete("orden");
        else params.set("orden", value);
        params.delete("pagina");
        router.push("/propiedades" + (params.size ? "?" + params : ""), { scroll: false });
      }} />
  );
}
