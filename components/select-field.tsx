"use client";

import { useId, useRef } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import type { Option } from "./options";

/** Select de shadcn que también se envía en formularios comunes (Radix agrega un select oculto con `name`). */
export function SelectField({ label, hint, name, options, defaultValue, value, onValueChange, className, required, placeholder, error }: {
  label: string;
  hint?: string;
  name?: string;
  options: Option[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  required?: boolean;
  placeholder?: string;
  error?: string;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const errorId = useId();
  return (
    <div className={"field " + (className ?? "")} onInvalid={(event) => {
      if (!error) return;
      event.preventDefault();
      trigger.current?.closest("details")?.setAttribute("open", "");
      trigger.current?.focus();
    }}>
      <span className="field-label">{label}{hint && <small> {hint}</small>}</span>
      <Select name={name} defaultValue={defaultValue} value={value} onValueChange={onValueChange} required={required}>
        <SelectTrigger ref={trigger} className="select-trigger w-full" aria-label={label}
          aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
          <SelectValue placeholder={placeholder}>{options.find((option) => option.value === value)?.label}</SelectValue>
        </SelectTrigger>
        <SelectContent position="popper" align="start" sideOffset={2} collisionPadding={12} className="select-content">
          {options.map((o) => <SelectItem key={o.value} value={o.value} className="select-item">{o.label}</SelectItem>)}
        </SelectContent>
      </Select>
      {error && <small className="select-error" id={errorId}>{error}</small>}
    </div>
  );
}
