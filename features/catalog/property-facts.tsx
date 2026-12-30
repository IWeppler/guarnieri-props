import { LuBath, LuBedDouble, LuCarFront, LuLandPlot, LuLayoutGrid, LuMaximize } from "react-icons/lu";
import { keyFacts, type PropertyListing, type PropertyFactType } from "./data";

const icons = {
  bedrooms: LuBedDouble,
  bathrooms: LuBath,
  rooms: LuLayoutGrid,
  garage: LuCarFront,
  covered: LuMaximize,
  total: LuLandPlot,
} satisfies Record<PropertyFactType, typeof LuBath>;

export function PropertyFacts({ property, compact = false, catalog = false }: {
  property: PropertyListing; compact?: boolean; catalog?: boolean;
}) {
  const facts = keyFacts(property);
  if (!facts.length) return null;

  if (compact) {
    const isLand = property.kind === "terreno" || property.kind === "campo";
    const preferredArea = isLand ? "total" : "covered";
    const secondaryArea = isLand ? "covered" : "total";
    const summary = facts.some((fact) => fact.type === preferredArea)
      ? facts.filter((fact) => fact.type !== secondaryArea)
      : facts;
    const visible = catalog
      ? summary.filter(({ type }) => !["rooms", "garage"].includes(type)).concat(
        summary.filter(({ type }) => type === "rooms" || type === "garage"),
      ).slice(0, 3)
      : summary;

    return (
      <ul className="facts" role="list">
        {visible.map(({ type, label, value }) => {
          const Icon = icons[type];
          const garageLabel = value ? `Estacionamiento para ${value} ${value === "1" ? "vehículo" : "vehículos"}` : label;
          return (
            <li key={type} title={type === "garage" ? garageLabel : `${value} ${label}`}>
              <Icon size={19} aria-hidden="true" />
              {type === "garage" ? <span>{value || "Cochera"}<span className="sr-only">{value && " en cochera"}</span></span>
                : <span>{value}<span className="sr-only"> {label}</span></span>}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <dl className="fact-grid">
      {facts.map(({ type, label, value }) => {
        const Icon = icons[type];
        return (
          <div key={type}>
            <dt>{label}</dt>
            <dd>
              <Icon size={21} aria-hidden="true" />
              {type === "garage" ? (value || "Sí") : value}
              {type === "garage" && value && <span className="sr-only">{value === "1" ? " vehículo" : " vehículos"}</span>}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
