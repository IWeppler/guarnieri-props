"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const SOURCE_KEY = "gp_landing";

// Parámetros que las plataformas agregan solas a los enlaces (no hay que escribirlos).
const clickIds: [string, string][] = [["igsh", "instagram"], ["igshid", "instagram"], ["fbclid", "facebook"],
  ["gclid", "google"], ["gbraid", "google"], ["wbraid", "google"], ["ttclid", "tiktok"]];

/** Origen según la URL de llegada (utm_source escrito a mano o un click-id automático). Se recuerda durante la sesión. */
function landingSource(): { utm: string; click: string } {
  const params = new URLSearchParams(location.search);
  const utm = params.get("utm_source")?.slice(0, 60) ?? "";
  const click = clickIds.find(([param]) => params.has(param))?.[1] ?? "";
  try {
    if (utm || click) {
      sessionStorage.setItem(SOURCE_KEY, JSON.stringify({ utm, click }));
      return { utm, click };
    }
    const saved = JSON.parse(sessionStorage.getItem(SOURCE_KEY) ?? "null");
    return saved && typeof saved === "object" ? { utm: String(saved.utm ?? ""), click: String(saved.click ?? "") } : { utm, click };
  } catch {
    return { utm, click };
  }
}

function send(kind: "view" | "whatsapp", path: string) {
  const view = kind === "view";
  const landing = view ? landingSource() : { utm: "", click: "" };
  const body = JSON.stringify({ kind, path, referrer: view ? document.referrer : "", source: landing.utm, click: landing.click });
  if (!navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) {
    fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  }
}

/** Registra cada página vista y cada clic en un enlace de WhatsApp. */
export function Tracker() {
  const path = usePathname();

  useEffect(() => {
    send("view", path);
  }, [path]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.("a[href*='wa.me/']:not([data-share])");
      if (link) send("whatsapp", location.pathname);
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
