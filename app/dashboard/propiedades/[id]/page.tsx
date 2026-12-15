import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ListingForm } from "@/features/properties/listing-form";
import { columns, listingSchema } from "@/features/properties/data";
import { requireStaff } from "@/lib/supabase";

export const metadata = { title: "Editar propiedad" };

export default async function EditProperty({ params }: PageProps<"/dashboard/propiedades/[id]">) {
  const db = await requireStaff("customer");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await db.from("lite_properties").select(columns).eq("id", id).maybeSingle();
  if (error) throw new Error("No se pudo cargar la propiedad");
  if (!data) notFound();
  return <><Link href="/dashboard">← Propiedades</Link><h1>Editar propiedad</h1>
    <section className="panel editor"><ListingForm property={listingSchema.parse(data)} /></section></>;
}
