import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { sizedPhoto } from "@/lib/photo-sizes";
import { formatPrice, previewPhotos, statuses, type PropertyListing } from "./data";

const opWords = { venta: "en venta", alquiler: "por mes", temporario: "alquiler temporario" } as const;

/**
 * Portada a todo el ancho bajo un velo bordó. La foto es la que cargó el admin en
 * "Datos del sitio"; si no hay, la de la primera propiedad destacada, con su ficha.
 * El buscador va justo debajo del título para que la lista de zonas tenga lugar.
 */
export function HeroStage({ cover, mobileCover, featured, search, children }: {
  cover: string | null; mobileCover: string | null; featured?: PropertyListing; search: ReactNode; children: ReactNode;
}) {
  const fallback = featured ? previewPhotos(featured)[0] : undefined;
  const photo = cover ?? fallback;
  const tagged = !cover && featured && fallback ? featured : undefined;
  const mobileSrcSet = mobileCover && [640, 1200].map((width) => sizedPhoto(mobileCover, width) + " " + width + "w").join(", ");
  const stageClass = ["stage", !photo && "stage-plain", mobileCover && "stage-mobile-cover"].filter(Boolean).join(" ");
  return (
    <div className={stageClass}>
      {mobileSrcSet ? (
        <picture className="stage-photo" aria-hidden="true">
          <source media="(max-width: 820px)" srcSet={mobileSrcSet} sizes="100vw" />
          {photo ? (
            <Image src={photo} alt="" fill sizes="100vw" loading="eager" fetchPriority="high" />
          ) : (
            <Image src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="" fill loading="eager" fetchPriority="high" />
          )}
        </picture>
      ) : photo && (
        <div className="stage-photo" aria-hidden="true">
          <Image src={photo} alt="" fill sizes="100vw" preload />
        </div>
      )}
      <div className="wrap stage-inner">
        <div className="stage-copy">{children}</div>
        <div className="stage-search">{search}</div>
        {tagged && (
          <Link href={"/propiedades/" + tagged.slug} className="stage-tag">
            <span className="stage-tag-price">
              {formatPrice(tagged.price, tagged.currency)}{" "}
              <small>{tagged.price === null && tagged.operation === "alquiler" ? "en alquiler" : opWords[tagged.operation]}</small>
              {tagged.status === "reservada" && <> <span className="badge-status reservada">{statuses.reservada}</span></>}
            </span>
            <span className="stage-tag-title">{tagged.title}</span>
            <span className="stage-tag-place">{tagged.location}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
