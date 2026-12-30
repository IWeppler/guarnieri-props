import type { HeroData } from "../data";
import { HeroPhoto, HeroSearch } from "../parts";

export function Typographic({ photo, title, lede, locations }: HeroData) {
  return (
    <section className="hp6">
      <div className="wrap">
        <div className="hp6-head">
          <h1>{title}</h1>
          <p>{lede}</p>
        </div>
        <HeroSearch locations={locations} shape="line" />
        <HeroPhoto src={photo} sizes="(max-width: 1200px) 100vw, 1360px" className="hp6-strip" />
      </div>
    </section>
  );
}
