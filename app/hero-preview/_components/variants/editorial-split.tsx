import type { HeroData } from "../data";
import { HeroPhoto, HeroSearch } from "../parts";

export function EditorialSplit({ photo, title, lede, address, locations }: HeroData) {
  return (
    <section className="hp2">
      <h1>{title}</h1>
      <HeroPhoto src={photo} sizes="(max-width: 640px) 90vw, 45vw" className="hp2-photo" />
      <div className="hp2-search">
        <HeroSearch locations={locations} />
      </div>
      <div className="hp2-foot">
        <p>{lede}</p>
        <p className="hp2-address">{address}</p>
      </div>
    </section>
  );
}
