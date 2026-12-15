import Link from "next/link";
import { ListingForm } from "@/features/properties/listing-form";
import { requireStaff } from "@/lib/supabase";

export const metadata = { title: "Nueva propiedad" };

export default async function NewProperty() {
  await requireStaff("customer");
  return <><Link href="/dashboard">← Propiedades</Link><h1>Nueva propiedad</h1><section className="panel editor"><ListingForm /></section></>;
}
