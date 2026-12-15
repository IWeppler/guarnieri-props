import { randomUUID } from "node:crypto";
import Link from "next/link";
import { PropertyForm } from "@/features/catalog/property-form";
import { requireAdmin } from "@/lib/supabase";

export const metadata = { title: "Cargar propiedad" };

export default async function NewProperty() {
  await requireAdmin();
  return (
    <>
      <Link href="/panel/propiedades" className="back">Propiedades</Link>
      <h1>Cargar propiedad</h1>
      <PropertyForm id={randomUUID()} />
    </>
  );
}
