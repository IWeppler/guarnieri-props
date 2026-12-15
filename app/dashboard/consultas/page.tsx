import Link from "next/link";
import { requireInquiries } from "@/features/inquiries/access";
import { markInquiry } from "@/features/inquiries/actions";
import { pageSize, readPage } from "@/lib/pagination";
import { customerService, requireStaff } from "@/lib/supabase";

export const metadata = { title: "Consultas" };

export default async function Inquiries({ searchParams }: PageProps<"/dashboard/consultas">) {
  await requireStaff("customer");
  await requireInquiries();
  const params = await searchParams;
  const page = readPage(typeof params.pagina === "string" ? params.pagina : undefined);
  const offset = (page - 1) * pageSize;
  const { data, error } = await customerService().from("lite_inquiries")
    .select("id,property_id,name,email,message,read_at,created_at,lite_properties(title)")
    .order("created_at", { ascending: false }).order("id").range(offset, offset + pageSize);
  if (error) throw new Error("No se pudieron cargar las consultas");
  return <>
    <h1>Consultas</h1>
    {data.length ? <ul className="records inquiries">{data.slice(0, pageSize).map((row) => <li key={row.id}>
      <div><strong>{row.name}</strong>
        <Link href={"/dashboard/propiedades/" + row.property_id}>
          {row.lite_properties && "title" in row.lite_properties ? String(row.lite_properties.title) : "Ver propiedad"}
        </Link>
        <a href={"mailto:" + row.email}>{row.email}</a>
        <p className="description">{row.message}</p>
        <time dateTime={row.created_at}>{new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(row.created_at))}</time>
      </div>
      {row.read_at ? <span className="status">Leída</span> : <form action={markInquiry.bind(null, row.id)}><button className="secondary">Marcar como leída</button></form>}
    </li>)}</ul> : <p className="panel">No hay consultas en esta página.</p>}
    {(page > 1 || data.length > pageSize) && <nav className="pagination" aria-label="Páginas">
      {page > 1 && <Link href={"/dashboard/consultas?pagina=" + (page - 1)}>← Anterior</Link>}
      <span>Página {page}</span>
      {page < 1000 && data.length > pageSize && <Link href={"/dashboard/consultas?pagina=" + (page + 1)}>Siguiente →</Link>}
    </nav>}
  </>;
}
