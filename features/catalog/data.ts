import { unstable_cache } from "next/cache";
import { z } from "zod";
import { env } from "@/lib/config";
import { adminDb, demoMode, readPublicData } from "@/lib/supabase";
import { demoProperties } from "./demo";

import { kinds, operations, badgeLabels, statuses } from "./labels";

export { kinds, operations, badgeLabels, statuses };

type Keys<T> = [keyof T & string, ...(keyof T & string)[]];
const keys = <T extends object>(o: T) => Object.keys(o) as Keys<T>;

export const photoSchema = z.object({ id: z.uuid(), path: z.string(), position: z.number() });

export const propertySchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  operation: z.enum(keys(operations)),
  kind: z.enum(keys(kinds)),
  status: z.enum(keys(statuses)),
  location: z.string(),
  address: z.string(),
  price: z.coerce.number().nullable(),
  currency: z.enum(["USD", "ARS"]),
  rooms: z.number().nullable(),
  bedrooms: z.number().nullable(),
  bathrooms: z.number().nullable(),
  covered_m2: z.coerce.number().nullable(),
  total_m2: z.coerce.number().nullable(),
  garage: z.boolean(),
  garage_spaces: z.number().int().min(1).max(99).nullable().optional(),
  amenities: z.array(z.string()),
  featured: z.boolean(),
  published: z.boolean(),
  cover_path: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  gp_photos: z.array(photoSchema).default([]),
});

export type Property = z.infer<typeof propertySchema>;
export type Photo = z.infer<typeof photoSchema>;

const withPhotos = "*,gp_photos(id,path,position)";
const previewSchema = propertySchema.extend({
  gp_photos: z.array(photoSchema.pick({ path: true, position: true })).default([]),
});
const listingSchema = previewSchema.omit({ description: true, amenities: true, published: true, created_at: true, updated_at: true });
const adminRowSchema = previewSchema.pick({
  id: true, title: true, kind: true, location: true, operation: true, price: true, currency: true,
  published: true, status: true, featured: true, cover_path: true, gp_photos: true,
});
export type PropertyListing = z.infer<typeof listingSchema>;

function previewColumns(shape: object) {
  return [...Object.keys(shape).filter((column) => column !== "gp_photos"), "gp_photos(path,position)"];
}
const listingColumns = previewColumns(listingSchema.shape);
const adminColumns = previewColumns(adminRowSchema.shape).join(",");
/** Columnas agregadas después de la instalación original: si la base todavía no las tiene, se piden sin ellas. */
const newerColumns = ["garage_spaces", "slug"];

/**
 * Mientras no se ejecute supabase/property-slug.sql las propiedades no tienen slug:
 * se usa el id, y la ficha funciona igual en /propiedades/<id>.
 */
function withSlug(row: unknown) {
  return row && typeof row === "object" && !("slug" in row) && "id" in row ? { ...row, slug: row.id } : row;
}
const parseProperties = (rows: unknown) => propertySchema.array().parse((rows as unknown[]).map(withSlug)).map(sortPhotos);

export const pageSize = 12;

export type CatalogFilters = {
  operations?: Property["operation"][];
  kinds?: Property["kind"][];
  bedrooms?: number;
  q?: string;
  location?: string;
  amenities?: string[];
  currency?: Property["currency"];
  maxPrice?: number;
  order?: "menor" | "mayor" | "recientes";
  includeReserved?: boolean;
};

function readChoices<T extends string>(param: string | string[] | undefined, options: Record<T, string>) {
  const values = Array.isArray(param) ? param : param ? [param] : [];
  const selected = [...new Set(values)].filter((value): value is T => Object.hasOwn(options, value));
  return selected.length ? selected : undefined;
}

export function readFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const one = (v: unknown) => (typeof v === "string" ? v : undefined);
  const bedrooms = Number(one(params.dormitorios));
  const q = one(params.q)?.trim().slice(0, 60);
  const location = one(params.ubicacion)?.trim().slice(0, 80);
  const currency = one(params.moneda);
  const order = one(params.orden);
  const price = one(params.hasta) ?? "";
  const maxPrice = /^(?:\d{1,12}|\d{1,3}(?:\.\d{3}){1,3})$/.test(price) ? Number(price.replaceAll(".", "")) : 0;
  const amenityParams = params.comodidad ?? [];
  const amenities = [...new Set((Array.isArray(amenityParams) ? amenityParams : [amenityParams])
    .filter((value) => value.trim() && value.length <= 40))].slice(0, 31);
  return {
    operations: readChoices(params.operacion, operations),
    kinds: readChoices(params.tipo, kinds),
    bedrooms: Number.isInteger(bedrooms) && bedrooms > 0 && bedrooms < 10 ? bedrooms : undefined,
    q: q || undefined,
    location: location || undefined,
    amenities: amenities.length ? amenities : undefined,
    currency: currency === "USD" || currency === "ARS" ? currency : undefined,
    maxPrice: (currency === "USD" || currency === "ARS") && maxPrice > 0 ? maxPrice : undefined,
    order: order === "menor" || order === "mayor" || order === "recientes" ? order : undefined,
    includeReserved: one(params.estado) === "reservadas",
  };
}

function sortPhotos<T extends { gp_photos: Pick<Photo, "path" | "position">[] }>(property: T): T {
  return { ...property, gp_photos: property.gp_photos.toSorted((a, b) => a.position - b.position) };
}

function fetchPublicProperties(params: Record<string, string>, count = false) {
  const endpoint = new URL("/rest/v1/gp_properties", env("NEXT_PUBLIC_SUPABASE_URL"));
  endpoint.search = new URLSearchParams({ published: "eq.true", ...params }).toString();
  return readPublicData(endpoint, "properties", count);
}

async function fetchPublicListings(params: Record<string, string>, count = false) {
  let columns = listingColumns;
  while (true) {
    const response = await fetchPublicProperties({ ...params, select: columns.join(",") }, count);
    if (response.status !== 400) return response;
    const error = await response.clone().json().catch(() => null);
    const missing = error?.code === "42703" && typeof error.message === "string"
      ? newerColumns.find((column) => columns.includes(column) && error.message.includes(column)) : undefined;
    if (!missing) return response;
    columns = columns.filter((column) => column !== missing);
  }
}

async function readPublicListings(response: Response): Promise<PropertyListing[]> {
  if (!response.ok) throw new Error("No se pudo cargar el catálogo");
  return listingSchema.array().parse((await response.json() as unknown[]).map(withSlug)).map(sortPhotos);
}

async function publicListings(params: Record<string, string>): Promise<PropertyListing[]> {
  return readPublicListings(await fetchPublicListings(params));
}

function statusFilter(includeReserved = false) {
  return includeReserved ? "in.(disponible,reservada)" : "eq.disponible";
}

function words(value: string) {
  return value.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

// La búsqueda de Supabase usa comodines entre las palabras, también para barrios y ciudad.
function containsWords(text: string, parts: string[]) {
  let start = 0;
  for (const part of parts) {
    const index = text.indexOf(part, start);
    if (index === -1) return false;
    start = index + part.length;
  }
  return true;
}

function matches(p: Property, f: CatalogFilters) {
  const q = f.q?.toLowerCase();
  return (p.status === "disponible" || (f.includeReserved === true && p.status === "reservada"))
    && (!f.operations?.length || f.operations.includes(p.operation)) && (!f.kinds?.length || f.kinds.includes(p.kind))
    && (!f.currency || p.currency === f.currency)
    && (!f.maxPrice || (p.price !== null && p.price <= f.maxPrice))
    && (!f.bedrooms || (p.bedrooms ?? 0) >= f.bedrooms)
    && (!q || [p.title, p.location, p.address].some((value) => containsWords(value.toLowerCase(), words(q))))
    && (!f.location || [p.location, p.address].some((value) => containsWords(value.toLowerCase(), words(f.location!))))
    && (!f.amenities || f.amenities.every((amenity) => p.amenities.includes(amenity)));
}

function queryFilters(filters: CatalogFilters) {
  const params: Record<string, string> = { status: statusFilter(filters.includeReserved) };
  if (filters.currency) params.currency = "eq." + filters.currency;
  if (filters.maxPrice) params.price = "lte." + filters.maxPrice;
  if (filters.operations?.length) params.operation = `in.(${filters.operations.toSorted().join(",")})`;
  if (filters.kinds?.length) params.kind = `in.(${filters.kinds.toSorted().join(",")})`;
  if (filters.bedrooms) params.bedrooms = "gte." + filters.bedrooms;
  if (filters.amenities?.length) {
    // La sintaxis de arrays de Postgres conserva comillas, comas y barras de cada etiqueta.
    const values = filters.amenities.toSorted().map((value) => JSON.stringify(value)).join(",");
    params.amenities = "cs.{" + values + "}";
  }
  // Comas, espacios y otros signos funcionan como comodín: "Fisherton, Rosario" -> *Fisherton*Rosario*
  const anyOf = (value: string | undefined, columns: string[]) => {
    const term = words(value ?? "").join("*");
    return term ? "or(" + columns.map((column) => `${column}.ilike.*${term}*`).join(",") + ")" : null;
  };
  // La palabra clave y la ubicación (zona o dirección) tienen que cumplirse las dos.
  const groups = [anyOf(filters.q, ["title", "location", "address"]), anyOf(filters.location, ["location", "address"])]
    .filter(Boolean);
  if (groups.length) params.and = "(" + groups.join(",") + ")";
  return params;
}

// PostgREST devuelve 206 cuando hay más resultados. Next solo cachea HTTP 200 en fetch.
const readCatalogPage = unstable_cache(async (params: Record<string, string>) => {
  const response = await fetchPublicListings(params, true);
  const total = Number(response.headers.get("content-range")?.match(/\/(\d+)$/)?.[1]);
  if (!Number.isSafeInteger(total)) throw new Error("No se pudo contar las propiedades");
  // PostgREST responde 416 si la página pedida queda fuera del rango de resultados.
  const properties = response.status === 416 ? [] : await readPublicListings(response);
  return { properties, total };
}, ["catalog-page"], { revalidate: 60, tags: ["properties"] });

export async function getCatalog(page: number, filters: CatalogFilters): Promise<{ properties: PropertyListing[]; total: number }> {
  if ((filters.amenities?.length ?? 0) > 30) return { properties: [], total: 0 };
  const offset = (page - 1) * pageSize;
  const priceOrder = filters.order === "menor" || filters.order === "mayor";
  if (demoMode) {
    const matching = demoProperties.filter((p) => p.published && matches(p, filters));
    matching.sort((a, b) => {
      if (priceOrder) {
        if (a.currency !== b.currency) return b.currency.localeCompare(a.currency);
        if (a.price !== b.price) {
          if (a.price === null) return 1;
          if (b.price === null) return -1;
          return (a.price - b.price) * (filters.order === "menor" ? 1 : -1);
        }
      } else if (!filters.order && a.featured !== b.featured) return a.featured ? -1 : 1;
      return b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id);
    });
    return { properties: matching.slice(offset, offset + pageSize), total: matching.length };
  }
  // Cada moneda se ordena por separado. Nunca se comparan pesos con dólares.
  const order = priceOrder
    ? "currency.desc,price." + (filters.order === "menor" ? "asc" : "desc") + ".nullslast,"
    : filters.order === "recientes" ? "" : "featured.desc,";
  return readCatalogPage({
    ...queryFilters(filters), order: order + "created_at.desc,id", limit: String(pageSize), offset: String(offset),
  });
}

async function* readPublishedBatches<T>(columns: string, filters: Record<string, string> = {}) {
  const batchSize = 500;
  let after: string | undefined;
  while (true) {
    const response = await fetchPublicProperties({
      ...filters, select: "id," + columns, order: "id", limit: String(batchSize), ...(after ? { id: "gt." + after } : {}),
    });
    if (!response.ok) throw new Error("No se pudieron cargar las propiedades publicadas");
    const rows = await response.json() as (T & { id: string })[];
    yield rows;
    if (rows.length < batchSize) return;
    after = rows.at(-1)?.id;
  }
}

/** Comodidades del catálogo completo. El filtro usa las etiquetas guardadas en cada ficha. */
export async function getAmenityOptions(includeReserved = false): Promise<string[]> {
  const options = new Set<string>();
  if (demoMode) {
    for (const property of demoProperties) {
      if (property.published && matches(property, { includeReserved })) for (const amenity of property.amenities) options.add(amenity);
    }
  } else {
    try {
      for await (const rows of readPublishedBatches<{ amenities: string[] }>("amenities", { status: statusFilter(includeReserved) })) {
        for (const row of rows) for (const amenity of row.amenities) options.add(amenity);
      }
    } catch {
      return [];
    }
  }
  return [...options].filter((value) => value.trim() && value.length <= 40).sort((a, b) => a.localeCompare(b, "es"));
}

/** Localidades con propiedades publicadas, cuántas hay en cada una y sus direcciones (para el buscador). */
export async function getLocations(filters: CatalogFilters = {}): Promise<{ name: string; count: number; addresses: string[] }[]> {
  const otherFilters = { ...filters, location: undefined };
  const names = new Map<string, number>();
  const addresses = new Map<string, Set<string>>();
  const add = ({ location, address }: Pick<Property, "location" | "address">) => {
    names.set(location, (names.get(location) ?? 0) + 1);
    const known = addresses.get(location) ?? new Set<string>();
    if (address.trim()) known.add(address.trim());
    addresses.set(location, known);
  };
  if (demoMode) {
    for (const property of demoProperties) {
      if (property.published && matches(property, otherFilters)) add(property);
    }
  } else {
    try {
      for await (const rows of readPublishedBatches<{ location: string; address: string }>("location,address", queryFilters(otherFilters))) {
        for (const row of rows) add(row);
      }
    } catch {
      return [];
    }
  }
  const counts = [...names].map(([name, count]) => [name.toLowerCase(), count] as const);
  return [...names.keys()].map((name) => {
    const parts = words(name);
    const count = counts.reduce((total, [value, occurrences]) => total + (containsWords(value, parts) ? occurrences : 0), 0);
    return { name, count, addresses: [...(addresses.get(name) ?? [])] };
  })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
}

/** La vidriera prioriza las destacadas con foto. Las demás se muestran por fecha. */
export async function getShowcase() {
  const pool = demoMode ? [] : await publicListings({
    order: "featured.desc,created_at.desc,id", cover_path: "not.is.null", status: "eq.disponible", limit: "12",
  });
  const lead = pool.find((p) => p.featured && (p.kind === "casa" || p.kind === "quinta"));
  const ordered = lead ? [lead, ...pool.filter((p) => p.id !== lead.id)] : pool;
  // Si no hay foto de portada cargada, la primera va a la portada; el resto, al carrusel de destacadas.
  // Se completa hasta 7 con las más nuevas; si el admin marcó más destacadas, entran todas (hasta 10).
  return ordered.slice(0, Math.min(10, Math.max(7, pool.filter((p) => p.featured).length)));
}

export async function getLatest(limit = 9): Promise<PropertyListing[]> {
  if (demoMode) return demoProperties.filter((p) => p.published && p.status === "disponible").slice(0, limit);
  return publicListings({ order: "created_at.desc,id", status: "eq.disponible", limit: String(limit) });
}

/** Busca la ficha por su slug. También acepta el id, para los links viejos que llevaban /propiedades/<id>. */
export async function getPublicProperty(slugOrId: string): Promise<Property | undefined> {
  const byId = z.uuid().safeParse(slugOrId).success;
  if (!byId && !/^[a-z0-9-]{1,90}$/i.test(slugOrId)) return undefined;
  const key = byId ? "id" : "slug";
  const value = byId ? slugOrId : slugOrId.toLowerCase();
  if (demoMode) return demoProperties.find((p) => p[key] === value);
  const response = await fetchPublicProperties({ select: withPhotos, [key]: "eq." + value, limit: "1" });
  if (response.status === 400 && key === "slug") return undefined; // la base todavía no tiene slugs
  if (!response.ok) throw new Error("No se pudo cargar la propiedad");
  const [property] = parseProperties(await response.json());
  return property;
}

export async function getRelatedProperties(property: Property): Promise<PropertyListing[]> {
  const limit = 3;
  const candidates = demoMode
    ? demoProperties.filter((item) => item.published && item.status === "disponible" && item.id !== property.id)
    : [];
  const query = (filters: Record<string, string>, count = limit) => publicListings({
    ...filters,
    id: "neq." + property.id,
    status: "eq.disponible",
    order: "created_at.desc,id",
    limit: String(count),
  });
  const groups = [
    [["operation", property.operation], ["location", property.location]],
    [["operation", property.operation], ["kind", property.kind]],
    [["operation", property.operation]],
  ] as const;
  const results = await Promise.all(groups.map((filters) => {
    if (demoMode) {
      return candidates.filter((item) => filters.every(([key, value]) => item[key] === value)).slice(0, limit);
    }
    return query(Object.fromEntries(filters.map(([key, value]) => [key, "eq." + value])));
  }));
  const related = new Map(results.flat().map((item) => [item.id, item]));

  // Una localidad también puede figurar como "Barrio, Ciudad" en el catálogo.
  const city = property.location.split(",").at(-1)?.trim();
  const cityPattern = city?.split(/[^\p{L}\p{N}]+/u).filter(Boolean).join("*");
  if (related.size < limit && city && cityPattern) {
    const nearby = demoMode
      ? candidates.filter((item) => item.location.split(",").at(-1)?.trim().toLowerCase() === city.toLowerCase()).slice(0, limit)
      : await query({
          or: `(location.ilike.${cityPattern},location.ilike."*, ${cityPattern}")`,
        });
    for (const item of nearby) related.set(item.id, item);
  }

  return Array.from(related.values()).slice(0, limit);
}

export async function getPublishedIds(): Promise<Pick<Property, "id" | "slug" | "updated_at" | "cover_path">[]> {
  if (demoMode) return demoProperties;
  const properties: Pick<Property, "id" | "slug" | "updated_at" | "cover_path">[] = [];
  try {
    for await (const rows of readPublishedBatches<Pick<Property, "slug" | "updated_at" | "cover_path">>("slug,updated_at,cover_path")) properties.push(...rows);
  } catch {
    // Sin la columna slug todavía: las fichas se publican con el id.
    properties.length = 0;
    for await (const rows of readPublishedBatches<Pick<Property, "updated_at" | "cover_path">>("updated_at,cover_path")) properties.push(...rows.map((row) => ({ ...row, slug: row.id })));
  }
  return properties;
}

// --- Panel (llamar solo después de requireAdmin) ------------------------------

export type AdminFilters = { q?: string; ver?: "publicadas" | "borradores"; operation?: string; kind?: string; status?: string; featured?: boolean };

export function readAdminFilters(params: Record<string, string | string[] | undefined>): AdminFilters {
  const one = (v: unknown) => (typeof v === "string" && v ? v : undefined);
  const ver = one(params.ver);
  const operation = one(params.operacion), kind = one(params.tipo), status = one(params.estado);
  return {
    q: one(params.q)?.trim().slice(0, 60) || undefined,
    ver: ver === "publicadas" || ver === "borradores" ? ver : undefined,
    operation: operation && operation in operations ? operation : undefined,
    kind: kind && kind in kinds ? kind : undefined,
    status: status && status in statuses ? status : undefined,
    featured: one(params.destacadas) === "si" ? true : undefined,
  };
}

export async function getAdminProperties(page: number, f: AdminFilters = {}): Promise<z.infer<typeof adminRowSchema>[]> {
  const offset = (page - 1) * pageSize;
  if (demoMode) return demoProperties.slice(offset, offset + pageSize + 1);
  let query = adminDb().from("gp_properties").select(adminColumns);
  if (f.ver) query = query.eq("published", f.ver === "publicadas");
  if (f.operation) query = query.eq("operation", f.operation);
  if (f.kind) query = query.eq("kind", f.kind);
  if (f.status) query = query.eq("status", f.status);
  if (f.featured) query = query.eq("featured", true);
  if (f.q) {
    const term = "%" + f.q.replace(/[%_,()\\]/g, " ") + "%";
    query = query.or("title.ilike." + term + ",location.ilike." + term + ",address.ilike." + term);
  }
  const { data, error } = await query.order("created_at", { ascending: false }).order("id")
    .range(offset, offset + pageSize);
  if (error) throw new Error("No se pudieron cargar las propiedades");
  return adminRowSchema.array().parse(data).map(sortPhotos);
}

export async function getAdminProperty(id: string): Promise<Property | undefined> {
  if (!z.uuid().safeParse(id).success) return undefined;
  if (demoMode) return demoProperties.find((p) => p.id === id);
  const { data, error } = await adminDb().from("gp_properties").select(withPhotos).eq("id", id).maybeSingle();
  if (error) throw new Error("No se pudo cargar la propiedad");
  return data ? parseProperties([data])[0] : undefined;
}

// --- Formato -----------------------------------------------------------------

export function photoUrl(path: string) {
  return new URL("/storage/v1/object/public/gp-photos/" + path.split("/").map(encodeURIComponent).join("/"),
    env("NEXT_PUBLIC_SUPABASE_URL")).href;
}

export function coverPath(property: Pick<PropertyListing, "cover_path" | "gp_photos">) {
  return property.cover_path ?? property.gp_photos[0]?.path ?? null;
}

export function previewPhotos(property: Pick<PropertyListing, "cover_path" | "gp_photos">) {
  const paths = new Set([coverPath(property), ...property.gp_photos.map((photo) => photo.path)]);
  return Array.from(paths).filter((path) => path !== null).map(photoUrl);
}

const number = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

export function formatPrice(price: number | null, currency: string) {
  if (price === null) return "Consultar precio";
  return (currency === "USD" ? "U$S " : "$ ") + number.format(price);
}

export function formatArea(m2: number | null) {
  return m2 === null ? null : number.format(m2) + " m²";
}

/** Datos clave en el orden en que se leen en una ficha. */
export type PropertyFactType = "bedrooms" | "bathrooms" | "rooms" | "garage" | "covered" | "total";

export function keyFacts(p: PropertyListing) {
  const facts: { type: PropertyFactType; label: string; value: string }[] = [];
  if (p.bedrooms) facts.push({ type: "bedrooms", label: p.bedrooms === 1 ? "dormitorio" : "dormitorios", value: String(p.bedrooms) });
  if (p.bathrooms) facts.push({ type: "bathrooms", label: p.bathrooms === 1 ? "baño" : "baños", value: String(p.bathrooms) });
  if (p.rooms) facts.push({ type: "rooms", label: p.rooms === 1 ? "ambiente" : "ambientes", value: String(p.rooms) });
  if (p.garage) facts.push({ type: "garage", label: "Cochera", value: p.garage_spaces?.toString() ?? "" });
  if (p.covered_m2) facts.push({ type: "covered", label: "cubiertos", value: formatArea(p.covered_m2)! });
  if (p.total_m2) facts.push({ type: "total", label: p.kind === "terreno" || p.kind === "campo" ? "de superficie" : "de terreno", value: formatArea(p.total_m2)! });
  return facts;
}
