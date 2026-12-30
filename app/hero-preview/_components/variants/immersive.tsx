import type { HeroData } from "../data";
import { HeroPhoto, HeroSearch } from "../parts";

export function Immersive({ photo, title, lede, locations }: HeroData) {
  return (
    <section className="hp1">
      <HeroPhoto src={photo} sizes="(max-width: 1440px) 100vw, 1440px" />
      <div className="hp1-inner">
        <div className="hp1-copy">
          <h1>{title}</h1>
          <p>{lede}</p>
        </div>
        <HeroSearch locations={locations} shape="large" />
      </div>
    </section>
  );
}
