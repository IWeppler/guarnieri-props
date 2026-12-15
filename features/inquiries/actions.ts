"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormResult } from "@/lib/form-result";
import { customerService, requireStaff } from "@/lib/supabase";
import { requireInquiries } from "./access";

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(90),
  email: z.email().max(254),
  message: z.string().trim().min(5).max(1500),
});

export async function sendInquiry(id: string, _: FormResult, form: FormData): Promise<FormResult> {
  await requireInquiries();
  if (form.get("website")) return { success: "Consulta enviada." };
  const values = inquirySchema.safeParse({
    name: form.get("name"), email: String(form.get("email") ?? "").trim(), message: form.get("message"),
  });
  if (!values.success) return { error: "Revisá tu nombre, correo y mensaje." };
  const db = customerService();
  const { data, error } = await db.rpc("lite_submit_inquiry", {
    listing_id: z.uuid().parse(id), sender_name: values.data.name,
    sender_email: values.data.email, sender_message: values.data.message,
  });
  if (error || !data) return { error: "No se pudo enviar tu consulta. Volvé a intentar." };
  return { success: "Consulta enviada." };
}

export async function markInquiry(id: string) {
  await requireStaff("customer", true);
  await requireInquiries();
  const { error } = await customerService().from("lite_inquiries").update({ read_at: new Date().toISOString() })
    .eq("id", z.uuid().parse(id)).is("read_at", null);
  if (error) throw new Error("No se pudo marcar la consulta.");
  revalidatePath("/dashboard/consultas");
}
