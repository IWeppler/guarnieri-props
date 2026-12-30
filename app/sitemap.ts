import type { MetadataRoute } from "next";
import { getPublishedIds, photoUrl } from "@/features/catalog/data";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const properties = await getPublishedIds();
  return [
    { url: siteUrl + "/" },
    { url: siteUrl + "/propiedades" },
    { url: siteUrl + "/tasaciones" },
    ...properties.map((p) => ({
      url: siteUrl + "/propiedades/" + p.slug,
      lastModified: p.updated_at,
      ...(p.cover_path && { images: [photoUrl(p.cover_path)] }),
    })),
  ];
}
