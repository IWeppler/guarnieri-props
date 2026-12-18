import type { MetadataRoute } from "next";
import { getPublishedIds } from "@/features/catalog/data";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await getPublishedIds();
  return [
    { url: siteUrl, changeFrequency: "daily", priority: 1 },
    { url: siteUrl + "/propiedades", changeFrequency: "daily", priority: 0.9 },
    ...properties.map((p) => ({ url: siteUrl + "/propiedades/" + p.slug, lastModified: p.updated_at, priority: 0.7 })),
  ];
}
