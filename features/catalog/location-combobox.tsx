"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LuMapPin, LuX } from "react-icons/lu";

export type LocationOption = { name: string; count: number };

const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/**
 * Campo de ubicación con sugerencias (patrón combobox de ARIA).
 * Sugiere las localidades con propiedades publicadas, pero también acepta texto libre.
 */
export function LocationCombobox({ value, onChange, options, name, label = "Zona o dirección" }: {
  value: string;
  onChange: (value: string) => void;
  options: LocationOption[];
  name?: string;
  label?: string;
}) {
  const id = useId();
  const listId = id + "-list";
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const query = normalize(value);
  const matches = (query ? options.filter((o) => normalize(o.name).includes(query)) : options).slice(0, 8);
  const exact = matches.length === 1 && normalize(matches[0].name) === query;
  const showList = open && matches.length > 0 && !exact;
  const listRef = useRef<HTMLUListElement>(null);

  // Si la lista no entra en la pantalla (pantallas bajas), se acomoda la página para que se lea entera.
  useEffect(() => {
    const list = listRef.current;
    if (!showList || !list) return;
    const overflow = list.getBoundingClientRect().bottom - window.innerHeight + 12;
    if (overflow > 0) window.scrollBy({ top: overflow, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [showList]);

  function choose(name: string) {
    onChange(name);
    setOpen(false);
    setActive(-1);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % Math.max(matches.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setActive((i) => (i <= 0 ? matches.length - 1 : i - 1));
    } else if (event.key === "Enter" && showList && active >= 0) {
      // Elegir la sugerencia sin enviar el formulario todavía.
      event.preventDefault();
      choose(matches[active].name);
    } else if (event.key === "Escape" && showList) {
      event.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <div className="field combo">
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="combo-box">
        <LuMapPin size={16} aria-hidden="true" className="combo-icon" />
        <input
          ref={inputRef}
          id={id}
          name={name}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? listId + "-" + active : undefined}
          autoComplete="off"
          value={value}
          placeholder="Barrio o calle"
          maxLength={80}
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        {value && (
          <button type="button" className="combo-clear" aria-label="Borrar ubicación"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { onChange(""); inputRef.current?.focus(); }}>
            <LuX size={15} />
          </button>
        )}
      </div>
      <ul ref={listRef} id={listId} role="listbox" aria-label="Zonas con propiedades" className="combo-list" hidden={!showList}>
        {matches.map((o, i) => (
          <li key={o.name} id={listId + "-" + i} role="option" aria-selected={i === active}
            className="combo-option" data-active={i === active || undefined}
            // mousedown en vez de click: se ejecuta antes del blur del input.
            onMouseDown={(e) => { e.preventDefault(); choose(o.name); }}
            onMouseEnter={() => setActive(i)}>
            <span>{o.name}</span>
            <span className="combo-count">{o.count} {o.count === 1 ? "propiedad" : "propiedades"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
