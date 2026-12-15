import { notFound } from "next/navigation";
import { z } from "zod";

export function requireMode(mode: "customer" | "platform") {
  if (process.env.APP_MODE !== mode) notFound();
}

export function env(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("Falta configurar " + name);
  return value;
}

export const clientSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(2).max(90),
  domain: z.string().trim().toLowerCase().max(253)
    .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/),
  tagline: z.string().trim().max(160),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  logo_url: z.union([z.url({ protocol: /^https$/ }).max(500), z.literal("")]),
  whatsapp: z.string().trim().regex(/^(?:\d{8,15})?$/),
  inquiries_enabled: z.boolean(),
});

export type ClientConfig = z.infer<typeof clientSchema>;

export async function getClientConfig(fresh = false): Promise<ClientConfig> {
  requireMode("customer");
  const id = z.uuid().parse(env("CLIENT_ID"));
  const endpoint = new URL("/rest/v1/rpc/lite_client_config", env("PLATFORM_SUPABASE_URL"));
  endpoint.searchParams.set("client_id", id);
  const response = await fetch(endpoint, {
    headers: { apikey: env("PLATFORM_SUPABASE_ANON_KEY") },
    ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
  });
  if (!response.ok) throw new Error("No se pudo consultar la configuración de la inmobiliaria");
  const config: unknown = await response.json();
  if (!config) notFound();
  return clientSchema.parse(config);
}
