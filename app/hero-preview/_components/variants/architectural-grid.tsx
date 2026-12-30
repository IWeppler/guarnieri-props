import Link from "next/link";
import { formatPrice, previewPhotos } from "@/features/catalog/data";
import type { HeroData } from "../data";
import { HeroPhoto, HeroSearch } from "../parts";

export function ArchitecturalGrid({ photo, title, lede, address, locations, showcase }: HeroData) {
  // Una segunda foto real, distinta de la principal y enlazada a su ficha.
  const second = showcase.find((p) => {
    const first = previewPhotos(p)[0];
    return first && first !== photo;
  });
  return (
    <section className="hp4">
      <div className={"hp4-grid" + (second ? "" : " hp4-solo")}>
        <HeroPhoto src={photo} sizes="(max-width: 820px) 66vw, 42vw" className="hp4-main" />
        <div className="hp4-title"><h1>{title}</h1></div>
        {second && (
          <Link href={"/propiedades/" + second.slug} className="hp4-listing">
            <HeroPhoto src={previewPhotos(second)[0]} sizes="(max-width: 820px) 34vw, 33vw" preload={false} />
            <span className="hp4-caption">
              <strong>{formatPrice(second.price, second.currency)}</strong>
              <span>{second.location}</span>
              <span className="sr-only">{second.title}</span>
            </span>
          </Link>
        )}
        <div className="hp4-search"><HeroSearch locations={locations} shape="stack" /></div>
        <div className="hp4-office">
          <p>{lede}</p>
          <p>{address}</p>
        </div>
      </div>
    </section>
  );
}
