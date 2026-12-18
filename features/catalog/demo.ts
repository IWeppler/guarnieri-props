import { slugify } from "@/lib/slug";
import type { Property } from "./data";

// Datos de ejemplo para ver el sitio en desarrollo sin Supabase. No se usan en producción.
const base: Omit<Property, "id" | "slug" | "title" | "operation" | "kind" | "location" | "price" | "created_at" | "updated_at"> = {
  description: "", address: "", status: "disponible", rooms: null, bedrooms: null, bathrooms: null,
  covered_m2: null, total_m2: null, garage: false, garage_spaces: null, amenities: [], featured: false, published: true,
  cover_path: null, gp_photos: [], currency: "USD",
};

const day = (n: number) => new Date(Date.UTC(2026, 11, 14 - n)).toISOString();

const demoRows: Omit<Property, "slug">[] = [
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e01", title: "Casa de tres dormitorios con parque y pileta", operation: "venta", kind: "casa", location: "Marcos Paz", price: 135000, rooms: 5, bedrooms: 3, bathrooms: 2, covered_m2: 160, total_m2: 600, garage: true, garage_spaces: 2, featured: true, amenities: ["Pileta", "Parrilla", "Galería", "Calefacción a gas"], description: "Casa en planta baja sobre lote de 600 m². Living comedor con hogar, cocina independiente, tres dormitorios y dos baños completos.\n\nParque con pileta, parrilla techada y galería. Cochera para dos autos.", created_at: day(1), updated_at: day(1) },
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e02", title: "Lote en esquina a dos cuadras del centro", operation: "venta", kind: "terreno", location: "Marcos Paz", price: 28000, total_m2: 450, featured: true, created_at: day(3), updated_at: day(3) },
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e03", title: "Casa quinta con arboleda", operation: "venta", kind: "quinta", location: "General Las Heras", price: 98000, rooms: 4, bedrooms: 2, bathrooms: 1, covered_m2: 110, total_m2: 2500, garage: true, featured: true, amenities: ["Pileta", "Parrilla", "Quincho"], created_at: day(5), updated_at: day(5) },
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e04", title: "Departamento de dos ambientes con balcón", operation: "alquiler", kind: "departamento", location: "Marcos Paz", price: 420000, currency: "ARS", rooms: 2, bedrooms: 1, bathrooms: 1, covered_m2: 48, created_at: day(6), updated_at: day(6) },
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e05", title: "Local comercial sobre avenida", operation: "alquiler", kind: "local", location: "Marcos Paz", price: 650000, currency: "ARS", bathrooms: 1, covered_m2: 70, status: "reservada", created_at: day(8), updated_at: day(8) },
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e06", title: "Casa de fin de semana para la temporada", operation: "temporario", kind: "casa", location: "Marcos Paz", price: null, rooms: 3, bedrooms: 2, bathrooms: 1, total_m2: 800, amenities: ["Pileta", "Parrilla"], created_at: day(10), updated_at: day(10) },
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e07", title: "Fracción de campo de 5 hectáreas", operation: "venta", kind: "campo", location: "Navarro", price: 70000, total_m2: 50000, created_at: day(14), updated_at: day(14) },
  { ...base, id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e08", title: "PH al frente con patio", operation: "venta", kind: "ph", location: "Merlo", price: 62000, rooms: 3, bedrooms: 2, bathrooms: 1, covered_m2: 75, status: "vendida", created_at: day(20), updated_at: day(20) },
];

export const demoProperties: Property[] = demoRows.map((p) => ({ ...p, slug: slugify(p.title) }));
