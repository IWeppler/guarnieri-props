import Image from "next/image";
import Link from "next/link";
import { getPropertyViews } from "@/features/analytics/data";
import { AdminFilters } from "@/features/catalog/admin-filters";
import { RowActions } from "@/features/catalog/row-actions";
import { coverPath, formatPrice, getAdminProperties, kinds, operations, pageSize, photoUrl, readAdminFilters, statuses } from "@/features/catalog/data";
import { readPage } from "@/lib/pagination";
import { requireAdmin } from "@/lib/supabase";

export const metadata = { title: "Propiedades" };

export default async function AdminProperties({ searchParams }: PageProps<"/panel/propiedades">) {
  await requireAdmin();
  const params = await searchParams;
  const page = readPage(typeof params.pagina === "string" ? params.pagina : undefined);
  const filters = readAdminFilters(params);
  const filtered = Object.values(filters).some(Boolean);
  const rows = await getAdminProperties(page, filters);
  const list = rows.slice(0, pageSize);
  const views = await getPropertyViews(list.map((p) => p.id));
  const link = (p: number) => {
    const next = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string" && !["pagina", "guardada", "eliminada"].includes(e[0])));
    if (p > 1) next.set("pagina", String(p));
    return "/panel/propiedades" + (next.size ? "?" + next : "");
  };

  return (
    <>
      <div className="page-head">
        <h1>Propiedades</h1>
        <Link className="btn" href="/panel/propiedades/nueva">Cargar propiedad</Link>
      </div>
      {params.guardada === "borrador" && <p role="status" className="feedback">Borrador guardado. Todavía no se ve en el sitio.</p>}
      {typeof params.guardada === "string" && params.guardada !== "borrador" && <p role="status" className="feedback">Propiedad guardada. <Link href={"/propiedades/" + params.guardada} target="_blank">Ver en el sitio</Link></p>}
      {params.eliminada === "1" && <p role="status" className="feedback">Propiedad eliminada.</p>}

      <AdminFilters />

      {list.length ? (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Propiedad</th>
                <th scope="col">Operación</th>
                <th scope="col" className="num">Precio</th>
                <th scope="col">Estado</th>
                <th scope="col" className="num">Visitas</th>
                <th scope="col"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const cover = coverPath(p);
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="prop-cell">
                        <div className="thumb">{cover ? <Image src={photoUrl(cover)} alt="" fill sizes="72px" /> : <span>{kinds[p.kind]}</span>}</div>
                        <div className="admin-info">
                          <Link href={"/panel/propiedades/" + p.id} className="admin-title">{p.title}</Link>
                          <p className="muted">{kinds[p.kind]} · {p.location} · {p.gp_photos.length} {p.gp_photos.length === 1 ? "foto" : "fotos"}</p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Operación">{operations[p.operation]}</td>
                    <td data-label="Precio" className="num">{formatPrice(p.price, p.currency)}</td>
                    <td data-label="Estado">
                      <p className="tags">
                        <span className={"tag " + (p.published ? "on" : "off")}>{p.published ? "Publicada" : "Sin publicar"}</span>
                        {p.status !== "disponible" && <span className="tag">{statuses[p.status]}</span>}
                        {p.featured && <span className="tag gold">Destacada</span>}
                      </p>
                    </td>
                    <td data-label="Visitas" className="num">{views.get(p.id)?.views ?? 0}</td>
                    <td className="actions-cell"><RowActions id={p.id} title={p.title} published={p.published} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : page === 1 && !filtered ? (
        <div className="pane empty-pane">
          <h2>Cargá tu primera propiedad</h2>
          <p className="muted">Completá los datos, subí las fotos y publicala. Aparece en el sitio al instante.</p>
          <Link className="btn" href="/panel/propiedades/nueva">Cargar propiedad</Link>
        </div>
      ) : <p className="pane muted">Ninguna propiedad coincide con la búsqueda.</p>}

      {(page > 1 || rows.length > pageSize) && (
        <nav className="pager" aria-label="Páginas">
          {page > 1 ? <Link href={link(page - 1)}>Anterior</Link> : <span />}
          <span>Página {page}</span>
          {rows.length > pageSize ? <Link href={link(page + 1)}>Siguiente</Link> : <span />}
        </nav>
      )}
    </>
  );
}
