import Link from "next/link";
import { formatPrice, kinds, operations } from "@/features/catalog/data";
import { PropertyFacts } from "@/features/catalog/property-facts";
import type { HeroData } from "../data";
import { HeroPhoto, HeroSearch } from "../parts";

export function FeaturedProperty({ title, lede, locations, featured, featuredPhoto }: HeroData) {
  return (
    <section className="hp5">
      <div className="wrap">
        <div className="hp5-head">
          <h1>{title}</h1>
          <p>{lede}</p>
        </div>
        <HeroSearch locations={locations} />
        {featured && (
          <article className="hp5-feature" aria-labelledby="hp5-propiedad">
            <HeroPhoto src={featuredPhoto} sizes="(max-width: 820px) 100vw, 900px" />
            <div className="hp5-sheet">
              <p className="hp5-operation">{kinds[featured.kind]} en {operations[featured.operation].toLowerCase()}</p>
              <p className="hp5-price">{formatPrice(featured.price, featured.currency)}</p>
              <h2 id="hp5-propiedad">{featured.title}</h2>
              <p className="hp5-place">{featured.location}</p>
              <PropertyFacts property={featured} compact />
              <Link href={"/propiedades/" + featured.slug} className="hp5-link">Ver la ficha</Link>
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
