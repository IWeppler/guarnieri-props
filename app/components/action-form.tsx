"use client";

import { useActionState, type ReactNode } from "react";
import type { FormResult } from "@/lib/form-result";

export function ActionForm({ action, children, label, className }: {
  action: (state: FormResult, data: FormData) => Promise<FormResult>;
  children: ReactNode;
  label: string;
  className?: string;
}) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className={className ?? "form"}>
      {children}
      {state.error && <p role="alert" className="feedback error">{state.error}</p>}
      {state.success && <p role="status" className="feedback">{state.success}</p>}
      <button type="submit" disabled={pending}>{pending ? "Procesando…" : label}</button>
    </form>
  );
}
