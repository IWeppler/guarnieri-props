"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clientSchema } from "@/lib/config";
import type { FormResult } from "@/lib/form-result";
import { requireStaff } from "@/lib/supabase";

export async function saveClient(id: string | null, _: FormResult, form: FormData): Promise<FormResult> {
  const db = await requireStaff("platform", true);
  const values = clientSchema.safeParse({
    id: id ?? randomUUID(),
    name: form.get("name"),
    domain: form.get("domain"),
    tagline: form.get("tagline"),
    color: form.get("color"),
    logo_url: form.get("logo_url"),
    whatsapp: form.get("whatsapp"),
    inquiries_enabled: form.has("inquiries_enabled"),
  });
  if (!values.success) return { error: "Revisá los datos de marca, el dominio y el número de WhatsApp." };
  const { id: clientId, ...config } = values.data;
  const result = id
    ? await db.from("lite_clients").update(config).eq("id", clientId).select("id").single()
    : await db.from("lite_clients").insert(values.data).select("id").single();
  if (result.error?.code === "23505") return { error: "Ese dominio ya está asociado a un cliente." };
  if (result.error) return { error: "No se pudo guardar el cliente." };
  revalidatePath("/superadmin");
  if (!id) redirect("/superadmin/" + clientId);
  return { success: "Configuración guardada." };
}
