import Link from "next/link";
import { formatPrice, kinds, previewPhotos, type PropertyListing } from "./data";
import { PropertyFacts } from "./property-facts";
import { PropertyPreview } from "./property-preview";

const opWords = { venta: "en venta", alquiler: "por mes", temporario: "alquiler temporario" } as const;

/**
 * "La vidriera": las propiedades seleccionadas como fotos grandes de distinto tamaño,
 * como la vidriera de una inmobiliaria de barrio. Solo la primera carga con prioridad.
 */
export function HeroWindow({ properties }: { properties: PropertyListing[] }) {
  if (!properties.length) return null;
  return (
    <div className="window" data-count={properties.length}>
      <div className="window-head">
        <h2>En la vidriera</h2>
        <Link href="/propiedades" className="text-link" aria-label="Ver todas las propiedades">Ver todas</Link>
      </div>
      <ul className="window-row">
        {properties.map((p, i) => (
          <li key={p.id} className="window-item">
            <PropertyPreview photos={previewPhotos(p)} title={p.title} className="window-photo"
              placeholder={kinds[p.kind]} preload={i === 0} reveal
              sizes={i === 0 ? "(max-width: 820px) 91vw, 600px" : "(max-width: 820px) 91vw, 300px"} />
            <Link href={"/propiedades/" + p.id} className="window-link">
              <div className="window-caption">
                <p className="window-price">{formatPrice(p.price, p.currency)} <span>{p.price === null && p.operation === "alquiler" ? "en alquiler" : opWords[p.operation]}</span></p>
                <p className="window-title">{p.title}</p>
                <p className="window-meta">{p.location}</p>
                <PropertyFacts property={p} compact />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
