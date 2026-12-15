import Link from "next/link";
import { requireStaff } from "@/lib/supabase";

export const metadata = { title: "Inmobiliarias" };

export default async function Clients() {
  const db = await requireStaff("platform");
  const { data, error } = await db.from("lite_clients").select("id,name,domain,inquiries_enabled").order("name");
  if (error) throw new Error("No se pudieron cargar las inmobiliarias");
  return <>
    <div className="section-heading"><h1>Inmobiliarias</h1><Link className="button" href="/superadmin/nueva">Agregar inmobiliaria</Link></div>
    {data.length ? <ul className="records">{data.map((client) => <li key={client.id}>
      <div><Link href={"/superadmin/" + client.id}><strong>{client.name}</strong></Link><span>{client.domain}</span></div>
      <span className="status">{client.inquiries_enabled ? "Consultas activas" : "Solo propiedades"}</span>
    </li>)}</ul> : <p className="panel">Todavía no hay inmobiliarias registradas.</p>}
  </>;
}
