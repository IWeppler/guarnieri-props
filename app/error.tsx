"use client";

import { useEffect } from "react";
import { defaultSettings } from "@/lib/default-settings";
import { BrandMark, BrandName } from "./components/brand-mark";
import { WhatsAppIcon } from "./components/icons";

/**
 * Se muestra cuando falla la carga de una página, por ejemplo si Supabase no responde.
 * Usa los datos de contacto fijos porque los del panel pueden ser justamente lo que falló.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { name, phone, whatsapp } = defaultSettings;

  useEffect(() => console.error(error), [error]);

  return (
    <main className="site wrap empty-pane">
      <p className="brand brand-lockup"><BrandMark size={48} /> <BrandName name={name} /></p>
      <h1>No pudimos cargar la página</h1>
      <p className="muted">Probá de nuevo en un momento. Si necesitás una respuesta ahora, escribinos.</p>
      <a className="btn btn-wa" href={"https://wa.me/" + whatsapp} target="_blank" rel="noopener"><WhatsAppIcon size={18} /> WhatsApp {phone}</a>
      <button type="button" className="btn btn-ghost" onClick={() => retry()}>Reintentar</button>
    </main>
  );
}
