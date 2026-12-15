import Image from "next/image";
import { photoUrl } from "@/features/catalog/data";
import { demoMode } from "@/lib/supabase";

export const teamPhotoPath = "sitio/equipo.webp";

/** La foto es opcional. No dejamos un hueco si todavía no se cargó. */
export async function getTeamPhoto() {
  if (demoMode) return null;
  const url = photoUrl(teamPhotoPath);
  try {
    const response = await fetch(url, {
      method: "HEAD", next: { revalidate: 300, tags: ["team-photo"] }, signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return null;
    const version = response.headers.get("etag") ?? response.headers.get("last-modified") ?? "";
    return url + "?v=" + encodeURIComponent(version);
  } catch {
    return null;
  }
}

export async function TeamPhoto({ name }: { name: string }) {
  const src = await getTeamPhoto();
  if (!src) return null;
  return <Image className="team-photo" src={src} alt={"Equipo u oficina de " + name} width={1200} height={600} unoptimized />;
}
