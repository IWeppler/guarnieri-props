import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ClientForm } from "@/app/components/client-form";
import { clientSchema } from "@/lib/config";
import { requireStaff } from "@/lib/supabase";

export const metadata = { title: "Configuración de inmobiliaria" };

export default async function EditClient({ params }: PageProps<"/superadmin/[id]">) {
  const db = await requireStaff("platform");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await db.from("lite_clients").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("No se pudo cargar la inmobiliaria");
  if (!data) notFound();
  const client = clientSchema.parse(data);
  return <>
    <Link href="/superadmin">← Inmobiliarias</Link>
    <h1>{client.name}</h1>
    <p className="deployment-id">Identificador del despliegue <code>{client.id}</code></p>
    <section className="panel editor"><ClientForm client={client} /></section>
  </>;
}
