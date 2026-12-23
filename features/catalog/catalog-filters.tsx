"use client";

import Form from "next/form";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { LuChevronDown, LuSlidersHorizontal } from "react-icons/lu";
import { currencyOptions } from "@/components/options";
import { SelectField } from "@/components/select-field";
import type { CatalogFilters } from "./data";
import { kinds, operations } from "./labels";
import { LocationCombobox, type LocationOption } from "./location-combobox";

const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

function FilterGroup({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <details className="catalog-filter-group">
      <summary>
        <span>{label}</span>
        {value && <span className="filter-value">{value}</span>}
        <LuChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="catalog-filter-options">{children}</div>
    </details>
  );
}

function CheckboxOptions<T extends string>({ name, selected, onChange, options }: {
  name: string; selected: T[]; onChange: (values: T[]) => void; options: Record<T, string>;
}) {
  return (Object.keys(options) as T[]).map((key) => (
    <label key={key}>
      <input type="checkbox" name={name} value={key} checked={selected.includes(key)}
        onChange={(event) => onChange(event.target.checked ? [...selected, key] : selected.filter((value) => value !== key))} />
      {options[key]}
    </label>
  ));
}

function selectionSummary<T extends string>(selected: T[], options: Record<T, string>) {
  if (selected.length === 1) return options[selected[0]];
  return selected.length > 1 ? String(selected.length) : undefined;
}

export function CatalogFilterPanel({ filters, locations, amenities, mapView }: {
  filters: CatalogFilters;
  locations: LocationOption[];
  amenities: string[];
  mapView: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [location, setLocation] = useState(filters.location ?? "");
  const [selectedOperations, setOperations] = useState(filters.operations ?? []);
  const [selectedKinds, setKinds] = useState(filters.kinds ?? []);
  const [bedrooms, setBedrooms] = useState(String(filters.bedrooms ?? ""));
  const [currency, setCurrency] = useState(filters.currency ?? "");
  const [price, setPrice] = useState(filters.maxPrice?.toLocaleString("es-AR") ?? "");
  const [selected, setSelected] = useState(filters.amenities ?? []);
  const [amenityQuery, setAmenityQuery] = useState("");
  const options = [...new Set([...(filters.amenities ?? []), ...amenities])];
  const term = normalize(amenityQuery);
  const filterCount = (filters.amenities?.length ?? 0) + (filters.operations?.length ?? 0) + (filters.kinds?.length ?? 0)
    + [filters.bedrooms, filters.q, filters.location, filters.currency, filters.includeReserved].filter(Boolean).length;
  const resetHref = mapView ? "/propiedades?vista=mapa" : "/propiedades";
  const bedroomOptions = [...new Set([1, 2, 3, 4, ...(filters.bedrooms ? [filters.bedrooms] : [])])];

  return (
    <aside className="catalog-filter" aria-label="Filtros de propiedades" data-open={open}>
      <button type="button" className="catalog-filter-toggle" aria-expanded={open} aria-controls="catalog-filter-body" onClick={() => setOpen(!open)}>
        <LuSlidersHorizontal size={18} aria-hidden="true" /> Filtros
        {filterCount > 0 && <span className="filter-count">{filterCount}</span>}
        <LuChevronDown size={18} aria-hidden="true" className="filter-chevron" />
      </button>

      <div className="catalog-filter-body" id="catalog-filter-body">
        <div className="catalog-filter-head">
          <h2>Filtros</h2>
          {filterCount > 0 && <Link href={resetHref} className="text-link" onClick={() => setOpen(false)}>Limpiar</Link>}
        </div>
        <Form action="/propiedades" className="catalog-filter-form" onSubmit={() => setOpen(false)}>
          {mapView && <input type="hidden" name="vista" value="mapa" />}
          {filters.order && <input type="hidden" name="orden" value={filters.order} />}
          <label className="field"><span className="field-label">Palabra clave</span>
            <input name="q" type="search" defaultValue={filters.q} placeholder="Ej. Wilde 1120" maxLength={60} />
          </label>
          <div className="catalog-filter-groups">
            <FilterGroup label="Ubicación" value={location}>
              <LocationCombobox name="ubicacion" label="Zona o dirección" value={location} onChange={setLocation} options={locations} />
            </FilterGroup>
            <FilterGroup label="Operación" value={selectionSummary(selectedOperations, operations)}>
              <div className="catalog-filter-choices" role="group" aria-label="Operación">
                <CheckboxOptions name="operacion" selected={selectedOperations} onChange={setOperations} options={operations} />
              </div>
            </FilterGroup>
            <FilterGroup label="Tipo" value={selectionSummary(selectedKinds, kinds)}>
              <div className="catalog-filter-choices" role="group" aria-label="Tipo de propiedad">
                <CheckboxOptions name="tipo" selected={selectedKinds} onChange={setKinds} options={kinds} />
              </div>
            </FilterGroup>
            <FilterGroup label="Presupuesto" value={[currency, price].filter(Boolean).join(" ")}>
              <div className="budget-fields">
                <SelectField label="Moneda" name={currency ? "moneda" : undefined} required={Boolean(price)}
                  options={price ? currencyOptions : [{ value: "todas", label: "Todas" }, ...currencyOptions]}
                  value={currency || (price ? "" : "todas")} onValueChange={(value) => setCurrency(value === "todas" ? "" : value)}
                  placeholder="Elegí una moneda" error={price && !currency ? "Elegí la moneda del precio máximo." : undefined} />
                <label className="field"><span className="field-label">Precio máximo</span>
                  <input name="hasta" inputMode="numeric" placeholder="Sin límite" value={price}
                    onChange={(e) => {
                      const digits = e.target.value.split(",")[0].replace(/\D/g, "").slice(0, 12);
                      setPrice(Number(digits) ? Number(digits).toLocaleString("es-AR") : "");
                    }} />
                </label>
              </div>
            </FilterGroup>
            <FilterGroup label="Dormitorios" value={bedrooms ? bedrooms + " o más" : undefined}>
              <div className="catalog-filter-choices" role="radiogroup" aria-label="Dormitorios">
                <label>
                  <input type="radio" name="dormitorios" value="" checked={!bedrooms} onChange={() => setBedrooms("")} />
                  Cualquiera
                </label>
                {bedroomOptions.map((count) => (
                  <label key={count}>
                    <input type="radio" name="dormitorios" value={count} checked={bedrooms === String(count)} onChange={() => setBedrooms(String(count))} />
                    {count} o más
                  </label>
                ))}
              </div>
            </FilterGroup>
            {options.length > 0 && (
              <FilterGroup label="Comodidades" value={selected.length ? String(selected.length) : undefined}>
                {options.length > 6 && <input aria-label="Buscar comodidades" value={amenityQuery} onChange={(event) => setAmenityQuery(event.target.value)}
                  type="search" placeholder="Ej. pileta" onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />}
                <div className="catalog-filter-choices catalog-amenity-options">
                  {options.map((option) => (
                    <label key={option} hidden={!normalize(option).includes(term)}>
                      <input type="checkbox" name="comodidad" value={option} checked={selected.includes(option)}
                        onChange={(event) => setSelected(event.target.checked ? [...selected, option] : selected.filter((value) => value !== option))} />
                      {option}
                    </label>
                  ))}
                  {!options.some((option) => normalize(option).includes(term)) && <p className="muted">Sin coincidencias.</p>}
                </div>
              </FilterGroup>
            )}
          </div>
          <div className="catalog-filter-choices">
            <label>
              <input type="checkbox" name="estado" value="reservadas" defaultChecked={filters.includeReserved} />
              Incluir reservadas
            </label>
          </div>
          <button type="submit" className="btn">Aplicar filtros</button>
        </Form>
      </div>
    </aside>
  );
}
