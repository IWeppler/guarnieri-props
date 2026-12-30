"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import type { FormResult } from "@/lib/form-result";
import { withSizes } from "@/lib/photo-sizes";
import { savePhotoSizes } from "@/lib/save-photo-sizes";
import { settingsSchema } from "@/lib/site";
import { adminDb, demoMode, requireAdmin } from "@/lib/supabase";
import { sitePhotos, type SitePhotoKind } from "./site-photos";

const inquirySchema = z.object({
  name: z.string().trim().min(2).max(90),
  email: z.union([z.email().max(254), z.literal("")]),
  phone: z.string().max(40).refine((phone) => !phone || /\d{6}/.test(phone.replace(/\D/g, ""))),
  message: z.string().trim().min(5).max(2000),
});

const inquiryErrors: Record<string, string> = {
  name: "Revisá tu nombre: tiene que tener entre 2 y 90 letras.",
  email: "Revisá tu correo: tiene que ser como nombre@ejemplo.com, sin acentos ni ñ.",
  phone: "Revisá tu teléfono: escribí el número con código de área.",
  message: "Revisá tu mensaje: tiene que tener entre 5 y 2000 caracteres.",
};

// Al pegar un número (de WhatsApp o Contactos) suelen venir puntos, guiones especiales o caracteres invisibles.
function cleanPhone(value: FormDataEntryValue | null) {
  return String(value ?? "").replace(/\p{Cf}/gu, "").replace(/\p{Pd}/gu, "-")
    .replace(/[^0-9 +()-]/g, " ").replace(/ +/g, " ").trim();
}

export async function sendInquiry(propertyId: string | null, _: FormResult, form: FormData): Promise<FormResult> {
  if (form.get("website")) return { success: "¡Gracias! Te respondemos a la brevedad." };
  const values = inquirySchema.safeParse({
    name: form.get("name"), email: String(form.get("email") ?? "").trim(),
    phone: cleanPhone(form.get("phone")), message: form.get("message"),
  });
  if (!values.success) return { error: inquiryErrors[String(values.error.issues[0]?.path[0])] ?? "Revisá los datos del formulario." };
  if (!values.data.email && !values.data.phone) return { error: "Dejanos un teléfono o un correo para poder responderte." };
  if (demoMode) return { success: "¡Gracias! Te respondemos a la brevedad. (Modo demostración: no se guardó)" };

  const db = adminDb();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const contact = values.data.email ? db.from("gp_inquiries").select("id", { count: "exact", head: true }).eq("email", values.data.email)
    : db.from("gp_inquiries").select("id", { count: "exact", head: true }).eq("phone", values.data.phone);
  const recent = await contact.gte("created_at", since);
  if ((recent.count ?? 0) >= 5) return { error: "Recibimos varias consultas tuyas en la última hora. Escribinos por WhatsApp." };

  const id = propertyId && z.uuid().safeParse(propertyId).success ? propertyId : null;
  const { error } = await db.from("gp_inquiries").insert({ ...values.data, property_id: id });
  if (error) return { error: "No se pudo enviar la consulta. Probá de nuevo o escribinos por WhatsApp." };
  revalidatePath("/panel", "layout");
  return { success: "¡Gracias! Recibimos tu consulta y te respondemos a la brevedad." };
}

export async function setInquiryRead(id: string, read: boolean) {
  await requireAdmin(true);
  if (demoMode) return;
  const { error } = await adminDb().from("gp_inquiries")
    .update({ read_at: read ? new Date().toISOString() : null }).eq("id", z.uuid().parse(id));
  if (error) throw new Error("No se pudo actualizar la consulta");
  revalidatePath("/panel", "layout");
}

export async function saveSitePhoto(kind: SitePhotoKind, _: FormResult, form: FormData): Promise<FormResult> {
  await requireAdmin(true);
  if (!Object.hasOwn(sitePhotos, kind)) return { error: "Foto desconocida." };
  const { path, tag, width, height, done } = sitePhotos[kind];
  if (demoMode) return { error: "La carga de fotos requiere Supabase." };
  const file = form.get("photo");
  const remove = form.get("remove") === "on";
  const bucket = adminDb().storage.from("gp-photos");
  if (remove) {
    if (file instanceof File && file.size) return { error: "Elegí una foto nueva o marcá quitar la actual." };
    const { error } = await bucket.remove(withSizes(path));
    if (error) return { error: "No pudimos quitar la foto. Probá de nuevo." };
  } else {
    if (!(file instanceof File) || !file.size || file.size > 3 * 1024 * 1024 || !["image/jpeg", "image/webp", "image/png"].includes(file.type)) {
      return { error: "Elegí una foto JPG, PNG o WebP de hasta 3 MB." };
    }
    try {
      const { default: sharp } = await import("sharp");
      const photo = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 })
        .rotate().resize(width, height, { fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
      // Primero las copias: la dirección pública cambia recién cuando se reemplaza la original.
      await savePhotoSizes(bucket, path, photo, "3600");
      const { error } = await bucket.upload(path, photo, { contentType: "image/webp", cacheControl: "60", upsert: true });
      if (error) return { error: "No pudimos guardar la foto. Probá de nuevo." };
    } catch {
      return { error: "No pudimos leer la imagen. Probá con otra foto." };
    }
  }
  updateTag(tag);
  revalidatePath("/");
  revalidatePath("/panel/sitio");
  return { success: remove ? "Foto quitada." : done };
}

export async function saveSettings(_: FormResult, form: FormData): Promise<FormResult> {
  await requireAdmin(true);
  const values = settingsSchema.safeParse({
    ...Object.fromEntries(Object.keys(settingsSchema.shape).map((k) => [k, String(form.get(k) ?? "")])),
    whatsapp: String(form.get("whatsapp") ?? "").replace(/\D/g, ""),
    instagram: String(form.get("instagram") ?? "").trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, ""),
  });
  if (!values.success) {
    const field = String(values.error.issues[0]?.path[0]);
    const labels: Record<string, string> = { whatsapp: "el número de WhatsApp (solo números, con 54 y código de área)", email: "el correo", instagram: "el usuario de Instagram", name: "el nombre" };
    return { error: "Revisá " + (labels[field] ?? "los datos") + "." };
  }
  if (demoMode) return { error: "Modo demostración: conectá Supabase para guardar cambios." };
  // upsert: si falta la fila, un update no modifica nada y tampoco devuelve error.
  const { error } = await adminDb().from("gp_settings").upsert({ id: 1, ...values.data, updated_at: new Date().toISOString() });
  if (error) return { error: "No se pudieron guardar los datos del sitio." };
  updateTag("settings");
  revalidatePath("/", "layout");
  return { success: "Datos guardados. El sitio ya muestra la nueva información." };
}
