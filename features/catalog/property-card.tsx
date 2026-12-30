import Image from "next/image";
import Link from "next/link";
import { badgeLabels, formatPrice, kinds, photoUrl, previewPhotos, statuses, type PropertyListing } from "./data";
import { PropertyFacts } from "./property-facts";
import { PropertyPreview } from "./property-preview";
import { propertyLink } from "./property-link";

/** Operación y, si ya no está disponible, su estado. */
export function Badges({ property, inline = false }: { property: PropertyListing; inline?: boolean }) {
  return (
    <span className={"badges" + (inline ? " inline" : "")}>
      <span className="badge-op">{badgeLabels[property.operation]}</span>
      {property.status !== "disponible" && (
        <span className={"badge-status " + property.status}>{statuses[property.status]}</span>
      )}
    </span>
  );
}

export function PhotoOrPlaceholder({ property, path, sizes, priority = false }: {
  property: PropertyListing; path: string | null; sizes: string; priority?: boolean;
}) {
  if (!path) return <div className="photo-empty" aria-hidden="true"><span>{kinds[property.kind]}</span></div>;
  return <Image src={photoUrl(path)} alt={"Foto de " + property.title} fill sizes={sizes} preload={priority} />;
}

export function PropertyCard({ property, priority = false, returnUrl, compact = false }: {
  property: PropertyListing; priority?: boolean; returnUrl?: string; compact?: boolean;
}) {
  const place = [property.address, property.location].filter(Boolean).join(", ");
  const price = <p className="card-price">{formatPrice(property.price, property.currency)}
    {property.operation === "alquiler" && property.price !== null && <small> por mes</small>}
  </p>;
  return (
    <article id={"propiedad-" + property.id} className={"card" + (property.status !== "disponible" ? " is-closed" : "")}>
      <PropertyPreview photos={previewPhotos(property)} title={property.title} className="card-photo"
        placeholder={kinds[property.kind]} preload={priority}
        sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 380px" />
      <Badges property={property} />
      <Link href={propertyLink(property.slug, returnUrl)} className="card-link">
        <div className={compact ? "card-body compact-card" : "card-body"}>
          {compact ? <>
            <div className="card-summary">
              {price}
              <PropertyFacts property={property} compact catalog />
            </div>
            <h3 title={property.title}>{property.title}</h3>
            <p className="card-place">{kinds[property.kind]} en {place}</p>
          </> : <>
            {price}
            <h3>{property.title}</h3>
            <p className="card-place">{kinds[property.kind]} en {place}</p>
            <PropertyFacts property={property} compact />
          </>}
        </div>
      </Link>
    </article>
  );
}
