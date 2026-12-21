import Image from "next/image";
import { getSitePhoto } from "./site-photos";

export const getTeamPhoto = () => getSitePhoto("equipo");

export async function TeamPhoto({ name }: { name: string }) {
  const src = await getTeamPhoto();
  if (!src) return null;
  return <Image className="team-photo" src={src} alt={"Equipo u oficina de " + name} width={1200} height={600} sizes="(max-width: 1248px) 100vw, 1200px" />;
}
