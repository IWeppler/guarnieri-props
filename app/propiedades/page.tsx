import "leaflet/dist/leaflet.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LuLayoutGrid, LuMap, LuX } from "react-icons/lu";
import { SiteShell } from "@/app/components/site-shell";
import { CatalogFilterPanel } from "@/features/catalog/catalog-filters";
import { CatalogOrder } from "@/features/catalog/catalog-order";
import { CatalogMap } from "@/features/catalog/catalog-map";
import { formatPrice, getAmenityOptions, getCatalog, getLocations, kinds, operations, pageSize, readFilters, type CatalogFilters, type PropertyListing } from "@/features/catalog/data";
import { locateListings } from "@/features/catalog/map-data";
import { PropertyCard } from "@/features/catalog/property-card";
import { readPage } from "@/lib/pagination";
import { getSettings, ogImage, whatsappLink } from "@/lib/site";

export async function generateMetadata({ searchParams }: PageProps<"/propiedades">): Promise<Metadata> {
  const params = await searchParams;
  const page = readPage(typeof params.pagina === "string" ? params.pagina : undefined);
  const filters = readFilters(params);
  const hasFilters = activeFilters(filters).length > 0 || params.vista === "mapa" || Boolean(filters.order);
  const canonical = pageLink({}, hasFilters ? 1 : page);
  const settings = await getSettings();
  const title = "Propiedades en venta y alquiler en Marcos Paz" + (page > 1 && !hasFilters ? ` · Página ${page}` : "");
  const description = "Explorá casas, terrenos, quintas y departamentos en Marcos Paz y Zona Oeste. Compará precios y buscá por barrio, operación y dormitorios.";
  return {
    title, description,
    ...(hasFilters ? { robots: { index: false, follow: true } } : { alternates: { canonical } }),
    openGraph: { type: "website", locale: "es_AR", siteName: settings.name, url: canonical, title, description, images: [ogImage] },
  };
}

function pageLink(filters: CatalogFilters, page = 1, map = false) {
  const params = new URLSearchParams();
  for (const operation of filters.operations ?? []) params.append("operacion", operation);
  for (const kind of filters.kinds ?? []) params.append("tipo", kind);
  if (filters.bedrooms) params.set("dormitorios", String(filters.bedrooms));
  if (filters.q) params.set("q", filters.q);
  if (filters.location) params.set("ubicacion", filters.location);
  if (filters.currency) params.set("moneda", filters.currency);
  if (filters.maxPrice) params.set("hasta", String(filters.maxPrice));
  if (filters.order) params.set("orden", filters.order);
  if (filters.includeReserved) params.set("estado", "reservadas");
  for (const amenity of filters.amenities ?? []) params.append("comodidad", amenity);
  if (page > 1) params.set("pagina", String(page));
  if (map) params.set("vista", "mapa");
  return "/propiedades" + (params.size ? "?" + params : "");
}

function heading(f: CatalogFilters) {
  const kind = f.kinds?.length === 1
    ? { casa: "Casas", departamento: "Departamentos", ph: "PH", terreno: "Terrenos", quinta: "Casas quinta", local: "Locales", galpon: "Galpones", campo: "Campos", otro: "Propiedades" }[f.kinds[0]]
    : "Propiedades";
  const operation = f.operations?.length === 1 ? f.operations[0] : undefined;
  const op = operation === "venta" ? " en venta" : operation === "alquiler" ? " en alquiler" : operation === "temporario" ? " en alquiler temporario" : "";
  return kind + op + (f.location ? " en " + f.location : "");
}

function activeFilters(f: CatalogFilters) {
  const applied: { label: string; remove: Partial<CatalogFilters> }[] = [];
  if (f.includeReserved) applied.push({ label: "Incluir reservadas", remove: { includeReserved: false } });
  if (f.location) applied.push({ label: f.location, remove: { location: undefined } });
  for (const op of f.operations ?? []) applied.push({ label: operations[op], remove: { operations: f.operations?.filter((o) => o !== op) } });
  for (const kind of f.kinds ?? []) applied.push({ label: kinds[kind], remove: { kinds: f.kinds?.filter((k) => k !== kind) } });
  if (f.currency) applied.push({
    label: f.maxPrice ? "Hasta " + formatPrice(f.maxPrice, f.currency) : (f.currency === "USD" ? "Dólares" : "Pesos"),
    remove: { currency: undefined, maxPrice: undefined },
  });
  if (f.bedrooms) applied.push({ label: f.bedrooms + " o más dormitorios", remove: { bedrooms: undefined } });
  if (f.q) applied.push({ label: "“" + f.q + "”", remove: { q: undefined } });
  for (const value of f.amenities ?? []) applied.push({ label: value, remove: { amenities: f.amenities?.filter((a) => a !== value) } });
  return applied;
}

async function MapResults({ properties, returnUrl }: { properties: PropertyListing[]; returnUrl: string }) {
  return <CatalogMap listings={await locateListings(properties)} returnUrl={returnUrl} />;
}

export default async function Catalog({ searchParams }: PageProps<"/propiedades">) {
  const params = await searchParams;
  const filters = readFilters(params);
  const page = readPage(typeof params.pagina === "string" ? params.pagina : undefined);
  const mapView = params.vista === "mapa";
  const [settings, { properties, total }, locations, amenities] = await Promise.all([
    getSettings(), getCatalog(page, filters), getLocations(filters), getAmenityOptions(filters.includeReserved),
  ]);
  const hasNext = page * pageSize < total;
  const formattedTotal = new Intl.NumberFormat("es-AR").format(total);
  const resetHref = mapView ? "/propiedades?vista=mapa" : "/propiedades";
  const returnUrl = pageLink(filters, page, mapView);
  const applied = activeFilters(filters);
  const searchDescription = applied.filter(({ remove }) => !("includeReserved" in remove)).map(({ label }) => label).join(", ");
  const alertMessage = "Hola, ¿me avisan cuando ingrese una propiedad" +
    (searchDescription ? " con estas características? " + searchDescription : " disponible?");

  return (
    <SiteShell settings={settings}>
      <div className="wrap catalog">
        <header className="catalog-header">
          <div className="catalog-title">
            <h1>{heading(filters)}</h1>
            <span className="catalog-total" aria-live="polite">
              <span aria-hidden="true">{formattedTotal}</span>
              <span className="sr-only">{formattedTotal} {total === 1 ? "resultado" : "resultados"}</span>
            </span>
          </div>
          <div className="catalog-tools">
            <CatalogOrder order={filters.order} />
            <nav className="catalog-view-switch" aria-label="Vista de resultados">
              <Link href={pageLink(filters, page)} aria-current={!mapView ? "page" : undefined} scroll={false}>
                <LuLayoutGrid size={16} aria-hidden="true" /> Lista
              </Link>
              <Link href={pageLink(filters, page, true)} aria-current={mapView ? "page" : undefined} prefetch={false} scroll={false}>
                <LuMap size={17} aria-hidden="true" /> Mapa
              </Link>
            </nav>
          </div>
        </header>
        <div className="catalog-layout">
          <CatalogFilterPanel key={JSON.stringify(filters)} filters={filters} locations={locations} amenities={amenities} mapView={mapView} />
          <section className="catalog-results" id={mapView ? "mapa" : undefined} aria-label="Resultados de la búsqueda">
            {applied.length > 0 && (
              <ul className="catalog-active-filters" aria-label="Filtros aplicados" role="list">
                {applied.map(({ label, remove }) => (
                  <li key={Object.keys(remove)[0] + label}>
                    <Link href={pageLink({ ...filters, ...remove }, 1, mapView)} aria-label={"Quitar filtro: " + label}>
                      {label} <LuX size={14} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {!filters.currency && (filters.order === "menor" || filters.order === "mayor") && (
              <p className="catalog-hint">Los precios se ordenan por moneda, primero en dólares y después en pesos.</p>
            )}
            {mapView && total > pageSize && <p className="catalog-hint">El mapa muestra los resultados de la página {page} de {Math.ceil(total / pageSize)}.</p>}
            {properties.length ? (
              mapView ? (
                <Suspense fallback={<div className="catalog-map-empty" role="status">Buscando las ubicaciones…</div>}>
                  <MapResults properties={properties} returnUrl={returnUrl} />
                </Suspense>
              ) : (
                <div className="cards">{properties.map((p, i) => <PropertyCard key={p.id} property={p} priority={i < 2} returnUrl={returnUrl} compact />)}</div>
              )
            ) : (
              <div className="empty catalog-empty">
                <p>{total ? "No hay propiedades en esta página." : "No encontramos propiedades con esos filtros."}</p>
                <p>{total ? <Link href={pageLink(filters, 1, mapView)}>Volver a la primera página</Link> : <>
                  <Link href={resetHref}>Ver todas las disponibles</Link> o <a href={whatsappLink(settings.whatsapp, alertMessage)} target="_blank" rel="noopener">pedir un aviso por WhatsApp</a>.
                </>}</p>
              </div>
            )}
            {(page > 1 || hasNext) && (
              <nav className="pager" aria-label="Páginas">
                {page > 1 ? <Link href={pageLink(filters, page - 1, mapView)}>Anterior</Link> : <span />}
                <span>Página {page}</span>
                {hasNext ? <Link href={pageLink(filters, page + 1, mapView)}>Siguiente</Link> : <span />}
              </nav>
            )}
          </section>
        </div>
      </div>
    </SiteShell>
  );
}
