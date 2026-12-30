import { cache } from "react";
import { coverPath, formatPrice, photoUrl, type PropertyListing } from "./data";

type Point = { lat: number; lon: number };
type Locality = { id: string; nombre: string; centroide: Point | null };
type Address = { localidad_censal: { id: string }; calle: { nombre: string }; altura: { valor: number }; ubicacion: Point | null };

export type MapListing = {
  id: string;
  slug: string;
  title: string;
  location: string;
  operation: PropertyListing["operation"];
  reserved: boolean;
  price: string;
  thumbnail: string | null;
  point: Point | null;
  approximate: boolean;
};

const provinces = new Set([
  "buenos aires", "catamarca", "chaco", "chubut", "cordoba", "corrientes", "entre rios", "formosa", "jujuy",
  "la pampa", "la rioja", "mendoza", "misiones", "neuquen", "rio negro", "salta", "san juan", "san luis",
  "santa cruz", "santa fe", "santiago del estero", "tierra del fuego", "tucuman", "ciudad autonoma de buenos aires",
]);
const normalize = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

function validPoint(point: Point | null | undefined): point is Point {
  return Boolean(point && Number.isFinite(point.lat) && Number.isFinite(point.lon)
    && Math.abs(point.lat) <= 90 && Math.abs(point.lon) <= 180);
}

async function geoRef<T>(resource: string, query: Record<string, string>, body?: object): Promise<T | null> {
  const url = new URL(resource, "https://apis.datos.gob.ar/georef/api/v2.0/");
  url.search = new URLSearchParams(query).toString();
  try {
    const response = await fetch(url, {
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      next: { revalidate: 604800 },
      signal: AbortSignal.timeout(3500),
    });
    return response.ok ? await response.json() as T : null;
  } catch {
    return null;
  }
}

const lookupLocality = cache(async (name: string, province?: string) => {
  const result = await geoRef<{ localidades_censales: Locality[] }>("localidades-censales", {
    nombre: name, exacto: "true", max: "5", ...(province ? { provincia: province } : {}),
  });
  const matches = result?.localidades_censales.filter((row) => normalize(row.nombre) === normalize(name));
  // Las localidades homónimas necesitan provincia para desambiguar.
  return matches?.length === 1 ? matches[0] : null;
});

const streetName = (value: string) => normalize(value).replace(/^(?:calle|av(?:enida)?\.?|bv\.?|boulevard)\s+/, "");

function addressQuery(address: string, localityId: string) {
  const streetAddress = address.split(",")[0].trim();
  const parsed = streetAddress.match(/^(.+?)\s+(\d+)(?:\s+bis)?$/iu);
  if (!parsed) return null;
  const [, street, number] = parsed;
  return { params: { direccion: streetAddress, localidad_censal: localityId, max: "5" }, street, number: Number(number) };
}

type AddressQuery = NonNullable<ReturnType<typeof addressQuery>>;
type AddressResult = { direcciones: Address[] };

function resolveAddress(result: AddressResult | null, { params, street, number }: AddressQuery) {
  const matches = result?.direcciones?.filter((row) => row.localidad_censal?.id === params.localidad_censal
    && row.altura?.valor === number && row.calle?.nombre && streetName(row.calle.nombre) === streetName(street));
  return matches?.length === 1 && validPoint(matches[0].ubicacion) ? matches[0].ubicacion : null;
}

async function lookupAddresses(queries: AddressQuery[]) {
  if (!queries.length) return [];
  if (queries.length > 1) {
    const batch = await geoRef<{ resultados: AddressResult[] }>("direcciones", {}, {
      direcciones: queries.map(({ params }) => ({ ...params, max: Number(params.max) })),
    });
    if (Array.isArray(batch?.resultados) && batch.resultados.length === queries.length
      && batch.resultados.every((result) => Array.isArray(result?.direcciones))) {
      return queries.map((query, index) => resolveAddress(batch.resultados[index], query));
    }
  }
  return Promise.all(queries.map(async (query) =>
    resolveAddress(await geoRef<AddressResult>("direcciones", query.params), query)));
}

export async function locateListings(properties: PropertyListing[]): Promise<MapListing[]> {
  const localities = await Promise.all(properties.map(async (property) => {
    const parts = property.location.split(",").map((part) => part.trim()).filter((part) => part && normalize(part) !== "argentina");
    const last = parts.at(-1);
    const province = parts.length > 1 && last && provinces.has(normalize(last)) ? parts.pop() : undefined;
    const name = parts.at(-1);
    return name ? lookupLocality(name, province) : null;
  }));
  const queries = new Map<string, AddressQuery>();
  const keys = properties.map((property, index) => {
    const locality = localities[index];
    const query = locality ? addressQuery(property.address, locality.id) : null;
    if (!query) return null;
    const key = JSON.stringify(query.params);
    queries.set(key, query);
    return key;
  });
  const ordered = [...queries.keys()].sort();
  const points = await lookupAddresses(ordered.map((key) => queries.get(key)!));
  const addresses = new Map(ordered.map((key, index) => [key, points[index]]));
  return properties.map((property, index) => {
    const locality = localities[index];
    const key = keys[index];
    const address = key ? addresses.get(key) : null;
    const cover = coverPath(property);
    return {
      id: property.id,
      slug: property.slug,
      title: property.title,
      location: property.location,
      operation: property.operation,
      reserved: property.status === "reservada",
      price: formatPrice(property.price, property.currency),
      thumbnail: cover ? photoUrl(cover) : null,
      point: address ?? (validPoint(locality?.centroide) ? locality.centroide : null),
      approximate: !address,
    };
  });
}
