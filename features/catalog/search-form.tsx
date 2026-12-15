"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "@/app/components/icons";
import { toOptions } from "@/components/options";
import { SelectField } from "@/components/select-field";
import { kinds, operations } from "./labels";
import { LocationCombobox, type LocationOption } from "./location-combobox";

const all = "todas";

export function SearchForm({ full = false, initial = {}, locations = [] }: {
  full?: boolean;
  initial?: { operation?: string; kind?: string; bedrooms?: number; q?: string; location?: string };
  locations?: LocationOption[];
}) {
  const router = useRouter();
  const [operation, setOperation] = useState(initial.operation ?? all);
  const [kind, setKind] = useState(initial.kind ?? all);
  const [bedrooms, setBedrooms] = useState(initial.bedrooms ? String(initial.bedrooms) : all);
  const [q, setQ] = useState(initial.q ?? "");
  const [location, setLocation] = useState(initial.location ?? "");
  const filtered = Boolean(initial.operation || initial.kind || initial.bedrooms || initial.q || initial.location);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (operation !== all) params.set("operacion", operation);
    if (kind !== all) params.set("tipo", kind);
    if (location.trim()) params.set("ubicacion", location.trim());
    if (full && bedrooms !== all) params.set("dormitorios", bedrooms);
    if (full && q.trim()) params.set("q", q.trim());
    router.push("/propiedades" + (params.size ? "?" + params : ""));
  }

  return (
    <form className={"search" + (full ? " search-full" : "")} role="search" onSubmit={submit}>
      <LocationCombobox value={location} onChange={setLocation} options={locations} />
      <SelectField label="Operación" value={operation} onValueChange={setOperation}
        options={[{ value: all, label: "Todas" }, ...toOptions(operations)]} />
      <SelectField label="Tipo" value={kind} onValueChange={setKind}
        options={[{ value: all, label: "Todos" }, ...toOptions(kinds)]} />
      {full && <>
        <SelectField label="Dormitorios" value={bedrooms} onValueChange={setBedrooms}
          options={[{ value: all, label: "Cualquiera" }, ...[1, 2, 3, 4].map((n) => ({ value: String(n), label: n + " o más" }))]} />
        <label className="field grow"><span className="field-label">Palabra clave</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ej. pileta, cochera, esquina" maxLength={60} />
        </label>
      </>}
      <button type="submit" className="btn"><SearchIcon size={18} /> Buscar</button>
      {full && filtered && <Link href="/propiedades" className="text-link clear">Limpiar</Link>}
    </form>
  );
}
