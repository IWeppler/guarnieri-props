import Image from "next/image";
import { coverUrl, type Listing } from "./data";

export function PropertyImage({ property, featured = false }: { property: Listing; featured?: boolean }) {
  if (!property.cover_path) return null;
  return (
    <div className={"property-image" + (featured ? " featured" : "")}>
      <Image
        src={coverUrl(property.cover_path)}
        alt={"Foto de " + property.title}
        sizes={featured ? "(max-width: 800px) 100vw, 760px" : "(max-width: 640px) 100vw, (max-width: 900px) 50vw, 370px"}
        fill
        preload={featured}
      />
    </div>
  );
}
