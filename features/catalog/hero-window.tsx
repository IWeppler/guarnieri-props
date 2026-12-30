import Link from "next/link";
import { formatPrice, kinds, previewPhotos, type PropertyListing } from "./data";
import { FeaturedSlider } from "./featured-slider";
import { PropertyFacts } from "./property-facts";
import { PropertyPreview } from "./property-preview";

const opWords = { venta: "en venta", alquiler: "por mes", temporario: "alquiler temporario" } as const;

/** "Propiedades destacadas": carrusel de fotos grandes con precio y datos básicos. */
export function HeroWindow({ properties }: { properties: PropertyListing[] }) {
  if (!properties.length) return null;
  return (
    <section className="window" aria-labelledby="destacadas">
      <FeaturedSlider head={<>
        <h2 id="destacadas">Propiedades destacadas</h2>
        <Link href="/propiedades" className="text-link window-all" aria-label="Ver todas las propiedades">Ver todas</Link>
      </>}>
        {properties.map((p) => (
          <li key={p.id} className="window-item">
            <PropertyPreview photos={previewPhotos(p)} title={p.title} className="window-photo"
              placeholder={kinds[p.kind]} reveal swipe={false}
              sizes="(max-width: 820px) 86vw, 400px" />
            <Link href={"/propiedades/" + p.slug} className="window-link">
              <div className="window-caption compact-card">
                <div className="card-summary">
                  <p className="window-price">{formatPrice(p.price, p.currency)} <span>{p.price === null && p.operation === "alquiler" ? "en alquiler" : opWords[p.operation]}</span></p>
                  <PropertyFacts property={p} compact catalog />
                </div>
                <h3 className="window-title" title={p.title}>{p.title}</h3>
                <p className="window-meta">{[p.address, p.location].filter(Boolean).join(", ")}</p>
              </div>
            </Link>
          </li>
        ))}
      </FeaturedSlider>
    </section>
  );
}
