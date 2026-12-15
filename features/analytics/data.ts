import { z } from "zod";
import { adminDb, demoMode } from "@/lib/supabase";

const count = z.coerce.number();

export const metricsSchema = z.object({
  views: count, visitors: count, whatsapp: count, inquiries: count,
  prev_views: count, prev_visitors: count, prev_whatsapp: count, prev_inquiries: count,
  mobile_share: count,
  daily: z.array(z.object({ day: z.string(), views: count, visitors: count })),
  top_properties: z.array(z.object({ id: z.uuid(), title: z.string(), views: count, whatsapp: count })),
  top_pages: z.array(z.object({ path: z.string(), views: count })),
  referrers: z.array(z.object({ source: z.string(), views: count })),
});

export type Metrics = z.infer<typeof metricsSchema>;

export const ranges = [7, 30, 90] as const;

export function readRange(value: unknown): (typeof ranges)[number] {
  const n = Number(value);
  return ranges.find((r) => r === n) ?? 30;
}

/** Llamar solo después de requireAdmin. */
export async function getMetrics(days: number): Promise<Metrics> {
  if (demoMode) return demoMetrics(days);
  const { data, error } = await adminDb().rpc("gp_metrics", { p_days: days });
  if (error) throw new Error("No se pudieron cargar las métricas");
  return metricsSchema.parse(data);
}

export async function getPropertyViews(ids: string[]) {
  const map = new Map<string, { views: number; whatsapp: number }>();
  if (!ids.length) return map;
  if (demoMode) {
    ids.forEach((id, i) => map.set(id, { views: 240 - i * 27, whatsapp: 18 - i * 2 }));
    return map;
  }
  const { data, error } = await adminDb().rpc("gp_property_views", { p_ids: ids });
  if (error) throw new Error("No se pudieron cargar las visitas por propiedad");
  for (const row of data as { property_id: string; views: number; whatsapp: number }[]) {
    map.set(row.property_id, { views: Number(row.views), whatsapp: Number(row.whatsapp) });
  }
  return map;
}

// Serie determinística para el modo demostración.
function demoMetrics(days: number): Metrics {
  const today = new Date();
  const daily = Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (days - 1 - i));
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    const views = Math.round(38 + 22 * Math.sin(i / 3.1) + (weekend ? 26 : 0) + i * 0.6);
    return { day: d.toISOString().slice(0, 10), views, visitors: Math.round(views * 0.62) };
  });
  const views = daily.reduce((s, d) => s + d.views, 0);
  return {
    views, visitors: Math.round(views * 0.58), whatsapp: Math.round(views * 0.045), inquiries: Math.round(days / 3),
    prev_views: Math.round(views * 0.86), prev_visitors: Math.round(views * 0.52), prev_whatsapp: Math.round(views * 0.05),
    prev_inquiries: Math.round(days / 4), mobile_share: 78, daily,
    top_properties: [
      { id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e01", title: "Casa de tres dormitorios con parque y pileta", views: 412, whatsapp: 31 },
      { id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e03", title: "Casa quinta con arboleda", views: 287, whatsapp: 19 },
      { id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e02", title: "Lote en esquina a dos cuadras del centro", views: 198, whatsapp: 12 },
      { id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e04", title: "Departamento de dos ambientes con balcón", views: 121, whatsapp: 9 },
    ],
    top_pages: [{ path: "/", views: 820 }, { path: "/propiedades", views: 544 }],
    referrers: [
      { source: "Directo", views: 640 }, { source: "instagram", views: 512 },
      { source: "whatsapp", views: 301 }, { source: "google", views: 233 }, { source: "facebook", views: 87 },
    ],
  };
}
