"use client";

import { useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { FormResult } from "@/lib/form-result";
import { useKeptForm } from "@/lib/use-kept-form";

export function ActionForm({ action, children, label, className }: {
  action: (state: FormResult, data: FormData) => Promise<FormResult>;
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  const form = useKeptForm(state, submit);
  const [waiting, setWaiting] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Si todavía hay fotos subiendo, guardar ahora las dejaría afuera.
    const uploading = Boolean(event.currentTarget.querySelector('[aria-busy="true"]'));
    setWaiting(uploading);
    if (uploading) event.preventDefault();
    else form.onSubmit(event);
  }

  return (
    <form {...form} onSubmit={onSubmit} className={className ?? "form"}>
      {children}
      {waiting && <p role="alert" className="feedback error">Esperá a que terminen de subir las fotos y volvé a guardar.</p>}
      {state.error && <p role="alert" className="feedback error">{state.error}</p>}
      {state.success && <p role="status" className="feedback">{state.success}</p>}
      <button type="submit" disabled={pending}>{pending ? "Procesando…" : label}</button>
    </form>
  );
}
