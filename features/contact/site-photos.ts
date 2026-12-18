import { photoUrl } from "@/features/catalog/data";
import { demoMode } from "@/lib/supabase";
import { sitePhotos, type SitePhotoKind } from "./site-photo-kinds";

export { sitePhotos, type SitePhotoKind };

/** Las fotos son opcionales: si todavía no se cargó, devuelve null. */
export async function getSitePhoto(kind: SitePhotoKind) {
  if (demoMode) return null;
  const { path, tag } = sitePhotos[kind];
  const url = photoUrl(path);
  try {
    const response = await fetch(url, {
      method: "HEAD", next: { revalidate: 300, tags: [tag] }, signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return null;
    const version = response.headers.get("etag") ?? response.headers.get("last-modified") ?? "";
    return url + "?v=" + encodeURIComponent(version);
  } catch {
    return null;
  }
}
