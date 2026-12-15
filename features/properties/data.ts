import { z } from "zod";
import { env, requireMode } from "@/lib/config";
import { pageSize } from "@/lib/pagination";

export const operationLabels = { venta: "Venta", alquiler: "Alquiler" };
export const columns = "id,title,description,location,operation,price,currency,published,cover_path,created_at,updated_at";

export const listingSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().max(4000),
  location: z.string().trim().min(2).max(120),
  operation: z.enum(["venta", "alquiler"]),
  price: z.number().positive().max(999999999999.99).nullable(),
  currency: z.enum(["USD", "ARS"]),
  published: z.boolean(),
  cover_path: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

export type Listing = z.infer<typeof listingSchema>;

async function publicListings(params: Record<string, string>): Promise<Listing[]> {
  requireMode("customer");
  const endpoint = new URL("/rest/v1/lite_properties", env("NEXT_PUBLIC_SUPABASE_URL"));
  endpoint.search = new URLSearchParams({ select: columns, published: "eq.true", ...params }).toString();
  const response = await fetch(endpoint, {
    headers: { apikey: env("NEXT_PUBLIC_SUPABASE_ANON_KEY") },
    next: { revalidate: 60, tags: ["public-listings"] },
  });
  if (!response.ok) throw new Error("No se pudo cargar el catálogo");
  return listingSchema.array().parse(await response.json());
}

export function getPublicListing(id: string) {
  return publicListings({ id: "eq." + z.uuid().parse(id), limit: "1" }).then(([property]) => property);
}

export function getPublicCatalog(page: number, operation?: string) {
  return publicListings({
    order: "created_at.desc,id",
    limit: String(pageSize + 1),
    offset: String((page - 1) * pageSize),
    ...(operation === "venta" || operation === "alquiler" ? { operation: "eq." + operation } : {}),
  });
}

export function coverUrl(path: string) {
  return new URL("/storage/v1/object/public/lite-property-media/" + path.split("/").map(encodeURIComponent).join("/"),
    env("NEXT_PUBLIC_SUPABASE_URL")).href;
}

export function formatPrice(price: number | null, currency: string) {
  if (price === null) return "Consultar precio";
  return currency + " " + new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(price);
}
