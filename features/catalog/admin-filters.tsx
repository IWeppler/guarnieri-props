"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import { SelectField } from "@/components/select-field";
import { toOptions, type Option } from "@/components/options";
import { kinds, operations, statuses } from "./labels";

// Radix Select no acepta "" como valor, así que "todas" representa "sin filtro".
const ALL = "todas";
const withAll = (label: string, options: Option[]) => [{ value: ALL, label }, ...options];

const selects: { param: string; label: string; options: Option[] }[] = [
  { param: "ver", label: "Publicación", options: withAll("Todas", [{ value: "publicadas", label: "Publicadas" }, { value: "borradores", label: "Sin publicar" }]) },
  { param: "operacion", label: "Operación", options: withAll("Todas", toOptions(operations)) },
  { param: "tipo", label: "Tipo", options: withAll("Todos", toOptions(kinds)) },
  { param: "estado", label: "Estado", options: withAll("Todos", toOptions(statuses)) },
  { param: "destacadas", label: "Destacadas", options: withAll("Todas", [{ value: "si", label: "Solo destacadas" }]) },
];

export function AdminFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value && value !== ALL) next.set(key, value); else next.delete(key);
    }
    next.delete("pagina");
    next.delete("guardada");
    next.delete("eliminada");
    const query = next.toString();
    startTransition(() => router.replace(pathname + (query ? "?" + query : ""), { scroll: false }));
  }

  function onSearch(value: string) {
    setQ(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => update({ q: value.trim() }), 300);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  const active = selects.some((s) => params.get(s.param)) || params.get("q");

  return (
    <div className="admin-filters" data-pending={pending || undefined}>
      <label className="admin-search">
        <LuSearch size={17} aria-hidden="true" />
        <input type="search" value={q} onChange={(e) => onSearch(e.target.value)}
          placeholder="Buscar por título, localidad o dirección" aria-label="Buscar propiedades" />
      </label>
      <div className="admin-selects">
        {selects.map((s) => (
          <SelectField key={s.param} label={s.label} options={s.options}
            value={params.get(s.param) ?? ALL} onValueChange={(v) => update({ [s.param]: v })} />
        ))}
        {active && (
          <button type="button" className="btn btn-ghost clear-filters"
            onClick={() => { setQ(""); update(Object.fromEntries(["q", ...selects.map((s) => s.param)].map((k) => [k, ""]))); }}>
            <LuX size={16} aria-hidden="true" /> Limpiar
          </button>
        )}
      </div>
    </div>
  );
}
