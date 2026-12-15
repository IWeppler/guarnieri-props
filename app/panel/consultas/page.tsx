import Link from "next/link";
import { setInquiryRead } from "@/features/contact/actions";
import { readPage } from "@/lib/pagination";
import { whatsappLink } from "@/lib/site";
import { adminDb, demoMode, requireAdmin } from "@/lib/supabase";

export const metadata = { title: "Consultas" };

type Inquiry = {
  id: string; name: string; email: string; phone: string; message: string; read_at: string | null; created_at: string;
  property_id: string | null; gp_properties: { title: string } | null;
};

const size = 20;
const when = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

async function load(page: number): Promise<Inquiry[]> {
  if (demoMode) return [
    { id: "00000000-0000-4000-8000-000000000001", name: "María López", email: "", phone: "11 5555-0101", message: "Hola, ¿la casa de tres dormitorios acepta permuta por un departamento?", read_at: null, created_at: new Date().toISOString(), property_id: "6f1d2c1e-0a4b-4c47-9a39-0f1c2b3d4e01", gp_properties: { title: "Casa de tres dormitorios con parque y pileta" } },
    { id: "00000000-0000-4000-8000-000000000002", name: "Jorge Díaz", email: "jorge@example.com", phone: "", message: "Quisiera tasar un lote en Marcos Paz.", read_at: new Date().toISOString(), created_at: new Date(Date.now() - 86400000).toISOString(), property_id: null, gp_properties: null },
  ];
  const offset = (page - 1) * size;
  const { data, error } = await adminDb().from("gp_inquiries")
    .select("id,name,email,phone,message,read_at,created_at,property_id,gp_properties(title)")
    .order("created_at", { ascending: false }).range(offset, offset + size);
  if (error) throw new Error("No se pudieron cargar las consultas");
  return data as unknown as Inquiry[];
}

function phoneToWhatsapp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("54")) return digits;
  return "549" + digits.replace(/^0/, "").replace(/^(\d{2,4})15/, "$1");
}

export default async function Inquiries({ searchParams }: PageProps<"/panel/consultas">) {
  await requireAdmin();
  const page = readPage(typeof (await searchParams).pagina === "string" ? String((await searchParams).pagina) : undefined);
  const rows = await load(page);
  const list = rows.slice(0, size);

  return (
    <>
      <div className="page-head"><h1>Consultas</h1></div>
      {list.length ? (
        <ul className="inbox">
          {list.map((q) => (
            <li key={q.id} className={q.read_at ? "read" : "unread"}>
              <div className="inbox-head">
                <strong>{q.name}</strong>
                <time dateTime={q.created_at}>{when.format(new Date(q.created_at))}</time>
              </div>
              <p className="muted">
                {q.property_id && q.gp_properties ? <>Sobre <Link href={"/panel/propiedades/" + q.property_id}>{q.gp_properties.title}</Link></> : "Consulta general"}
              </p>
              <p className="inbox-msg">{q.message}</p>
              <div className="inbox-actions">
                {q.phone && <a className="btn btn-wa" href={whatsappLink(phoneToWhatsapp(q.phone), "Hola " + q.name.split(" ")[0] + ", te escribo de Guarnieri Propiedades por tu consulta.")} target="_blank" rel="noopener">Responder por WhatsApp</a>}
                {q.phone && <a className="btn btn-ghost" href={"tel:" + q.phone.replace(/[^\d+]/g, "")}>{q.phone}</a>}
                {q.email && <a className="btn btn-ghost" href={"mailto:" + q.email}>{q.email}</a>}
                <form action={setInquiryRead.bind(null, q.id, !q.read_at)}>
                  <button type="submit" className="link-button">{q.read_at ? "Marcar como no leída" : "Marcar como leída"}</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : <div className="pane empty-pane"><h2>Sin consultas por ahora</h2><p className="muted">Las consultas que dejen en el sitio aparecen acá. Las de WhatsApp llegan directo al teléfono y se cuentan en el resumen.</p></div>}
      {(page > 1 || rows.length > size) && (
        <nav className="pager" aria-label="Páginas">
          {page > 1 ? <Link href={"/panel/consultas?pagina=" + (page - 1)}>Anterior</Link> : <span />}
          <span>Página {page}</span>
          {rows.length > size ? <Link href={"/panel/consultas?pagina=" + (page + 1)}>Siguiente</Link> : <span />}
        </nav>
      )}
    </>
  );
}
