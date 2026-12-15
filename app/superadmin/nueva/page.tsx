import Link from "next/link";
import { ClientForm } from "@/app/components/client-form";
import { requireStaff } from "@/lib/supabase";

export const metadata = { title: "Nueva inmobiliaria" };

export default async function NewClient() {
  await requireStaff("platform");
  return <><Link href="/superadmin">← Inmobiliarias</Link><h1>Nueva inmobiliaria</h1><section className="panel editor"><ClientForm /></section></>;
}
