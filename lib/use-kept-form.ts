"use client";

import { startTransition, useEffect, useRef, type FormEvent } from "react";
import type { FormResult } from "./form-result";

/**
 * React vacía el formulario después de cada `action`, aunque la respuesta sea un error.
 * Enviándolo desde onSubmit se conserva lo escrito, y solo se restablece si salió bien.
 */
export function useKeptForm(state: FormResult, submit: (data: FormData) => void) {
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) ref.current?.reset();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (event.defaultPrevented) return;
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => submit(data));
  }

  return { ref, action: submit, onSubmit };
}
