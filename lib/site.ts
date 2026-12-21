import { z } from "zod";
import { env } from "./config";
import { demoMode, readPublicData } from "./supabase";

export const settingsSchema = z.object({
  name: z.string().trim().min(2).max(90),
  tagline: z.string().trim().max(200),
  about: z.string().trim().max(2000),
  whatsapp: z.string().trim().regex(/^\d{8,15}$/),
  phone: z.string().trim().max(40),
  email: z.union([z.email().max(254), z.literal("")]),
  address: z.string().trim().max(120),
  city: z.string().trim().max(120),
  hours: z.string().trim().max(160),
  instagram: z.string().trim().regex(/^[A-Za-z0-9._]{0,30}$/),
});

export type Settings = z.infer<typeof settingsSchema>;

export const defaultSettings: Settings = {
  name: "Guarnieri Propiedades",
  tagline: "Casas, terrenos y quintas en Marcos Paz y la zona oeste.",
  about: "Somos una inmobiliaria de Marcos Paz. Te acompañamos en la compra, venta, alquiler y tasación de tu propiedad, con atención personal y conocimiento de cada barrio.",
  whatsapp: "541130962075",
  phone: "11 3096-2075",
  email: "",
  address: "Balcarce 2080",
  city: "Marcos Paz, Buenos Aires",
  hours: "Lunes a viernes de 9 a 18 h · Sábados de 9 a 13 h",
  instagram: "guarnieripropiedades",
};

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Imagen que se ve al compartir el sitio. Su fuente es scripts/og.html. */
export const ogImage = { url: "/og.png", width: 1200, height: 630, alt: "Guarnieri, propiedades en Marcos Paz" };

/** Configuración pública. Se cachea 5 minutos y el panel la invalida al guardar. */
export async function getSettings(): Promise<Settings> {
  if (demoMode) return defaultSettings;
  const endpoint = new URL("/rest/v1/gp_settings", env("NEXT_PUBLIC_SUPABASE_URL"));
  endpoint.search = new URLSearchParams({ select: Object.keys(defaultSettings).join(","), id: "eq.1" }).toString();
  const response = await readPublicData(endpoint, "settings");
  if (!response.ok) throw new Error("No se pudo cargar la configuración del sitio");
  const [row] = (await response.json()) as unknown[];
  return row ? settingsSchema.parse(row) : defaultSettings;
}

export function whatsappLink(number: string, text?: string) {
  return "https://wa.me/" + number + (text ? "?text=" + encodeURIComponent(text) : "");
}

export function mapsLink(settings: Settings) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(settings.address + ", " + settings.city);
}
