import Link from "next/link";
import type { HeroData } from "../data";
import { HeroSearch } from "../parts";

export function SearchFirst({ title, lede, locations, total }: HeroData) {
  return (
    <section className="hp3">
      <div className="wrap">
        <div className="hp3-head">
          <h1>{title}</h1>
          <p>{lede}</p>
        </div>
        <HeroSearch locations={locations} shape="large" />
        <div className="hp3-shortcuts">
          {locations.length > 0 && (
            <ul aria-label="Zonas con propiedades">
              {locations.slice(0, 5).map(({ name, count }) => (
                <li key={name}>
                  <Link href={"/propiedades?ubicacion=" + encodeURIComponent(name)}>{name} <span>{count}</span></Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/propiedades" className="hp3-all">{total === 1 ? "Ver la propiedad publicada" : "Ver las " + total + " propiedades"}</Link>
        </div>
      </div>
    </section>
  );
}
