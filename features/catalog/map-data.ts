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

async function geoRef<T>(resource: string, query: Record<string, string>): Promise<T | null> {
  const url = new URL(resource, "https://apis.datos.gob.ar/georef/api/v2.0/");
  url.search = new URLSearchParams(query).toString();
  try {
    const response = await fetch(url, { next: { revalidate: 604800 }, signal: AbortSignal.timeout(3500) });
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

const lookupAddress = cache(async (address: string, localityId: string) => {
  const streetAddress = address.split(",")[0].trim();
  const parsed = streetAddress.match(/^(.+?)\s+(\d+)(?:\s+bis)?$/iu);
  if (!parsed) return null;
  const [, street, number] = parsed;
  const result = await geoRef<{ direcciones: Address[] }>("direcciones", {
    direccion: streetAddress, localidad_censal: localityId, max: "5",
  });
  const matches = result?.direcciones.filter((row) => row.localidad_censal?.id === localityId
    && row.altura?.valor === Number(number) && row.calle?.nombre && streetName(row.calle.nombre) === streetName(street));
  return matches?.length === 1 && validPoint(matches[0].ubicacion) ? matches[0].ubicacion : null;
});

export async function locateListings(properties: PropertyListing[]): Promise<MapListing[]> {
  return Promise.all(properties.map(async (property) => {
    const parts = property.location.split(",").map((part) => part.trim()).filter((part) => part && normalize(part) !== "argentina");
    const last = parts.at(-1);
    const province = parts.length > 1 && last && provinces.has(normalize(last)) ? parts.pop() : undefined;
    const name = parts.at(-1);
    const locality = name ? await lookupLocality(name, province) : null;
    const address = locality && property.address ? await lookupAddress(property.address, locality.id) : null;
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
  }));
}
