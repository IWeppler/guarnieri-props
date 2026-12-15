import Link from "next/link";
import { z } from "zod";
import { columns, formatPrice, listingSchema, operationLabels } from "@/features/properties/data";
import { pageSize, readPage } from "@/lib/pagination";
import { requireStaff } from "@/lib/supabase";

export const metadata = { title: "Propiedades" };

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const db = await requireStaff("customer");
  const params = await searchParams;
  const page = readPage(typeof params.pagina === "string" ? params.pagina : undefined);
  const offset = (page - 1) * pageSize;
  const { data, error } = await db.from("lite_properties").select(columns)
    .order("created_at", { ascending: false }).order("id").range(offset, offset + pageSize);
  if (error) throw new Error("No se pudieron cargar las propiedades");
  const properties = z.array(listingSchema).parse(data);
  return <>
    <div className="section-heading">
      <h1>Propiedades</h1>
      {(properties.length > 0 || page > 1) && <Link className="button" href="/dashboard/propiedades/nueva">Nueva propiedad</Link>}
    </div>
    {params.guardada === "1" && <p role="status" className="feedback">Propiedad guardada.</p>}
    {properties.length ? <ul className="records">
      {properties.slice(0, pageSize).map((property) => <li key={property.id}>
        <div><Link href={"/dashboard/propiedades/" + property.id}><strong>{property.title}</strong></Link>
          <span>{property.location} · {operationLabels[property.operation]} · {formatPrice(property.price, property.currency)}</span></div>
        <span className="status">{property.published ? "Publicada" : "Borrador"}</span>
      </li>)}
    </ul> : page === 1 ? (
      <section className="panel empty-state">
        <h2>Cargá tu primera propiedad</h2>
        <p className="muted">Podés guardarla como borrador y publicarla cuando esté lista.</p>
        <Link className="button" href="/dashboard/propiedades/nueva">Nueva propiedad</Link>
      </section>
    ) : <p className="panel">No hay propiedades en esta página.</p>}
    {(page > 1 || properties.length > pageSize) && <nav className="pagination" aria-label="Páginas">
      {page > 1 && <Link href={"/dashboard?pagina=" + (page - 1)}>← Anterior</Link>}
      <span>Página {page}</span>
      {page < 1000 && properties.length > pageSize && <Link href={"/dashboard?pagina=" + (page + 1)}>Siguiente →</Link>}
    </nav>}
  </>;
}
