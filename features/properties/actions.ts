"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { notFound, redirect } from "next/navigation";
import sharp from "sharp";
import { z } from "zod";
import type { FormResult } from "@/lib/form-result";
import { requireStaff } from "@/lib/supabase";
import { listingSchema } from "./data";

const listingFields = listingSchema.pick({
  title: true, description: true, location: true, operation: true, price: true, currency: true, published: true,
});
const allowedImages = ["jpeg", "png", "webp", "heif"];
const maxImageBytes = 3.5 * 1024 * 1024;

export async function saveListing(id: string | null, _: FormResult, form: FormData): Promise<FormResult> {
  const db = await requireStaff("customer", true);
  const price = String(form.get("price") ?? "").trim();
  const values = listingFields.safeParse({
    title: form.get("title"), description: form.get("description"), location: form.get("location"),
    operation: form.get("operation"), price: price ? Number(price) : null,
    currency: form.get("currency"), published: form.has("published"),
  });
  if (!values.success) return { error: "Completá el título y la ubicación y revisá el precio." };
  const propertyId = id ? z.uuid().parse(id) : randomUUID();
  const previous = id
    ? await db.from("lite_properties").select("cover_path,updated_at").eq("id", propertyId).maybeSingle()
    : null;
  if (previous?.error) return { error: "No se pudo cargar la versión actual de la propiedad." };
  if (previous && !previous.data) notFound();
  if (previous && previous.data?.updated_at !== form.get("version")) {
    return { error: "La propiedad cambió desde que abriste el formulario. Recargá la página antes de guardar." };
  }

  const oldPath = previous?.data?.cover_path ?? null;
  const bucket = db.storage.from("lite-property-media");
  let newPath: string | null = null;
  const file = form.get("cover");
  if (file instanceof File && file.size > 0) {
    if (file.size > maxImageBytes) return { error: "La foto puede pesar hasta 3,5 MB." };
    let image: Buffer;
    try {
      const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25_000_000 });
      const metadata = await source.metadata();
      if (!metadata.format || !allowedImages.includes(metadata.format)) {
        return { error: "Subí una imagen JPG, PNG, WebP o AVIF." };
      }
      image = await source.rotate().resize(1800, 1350, { fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    } catch {
      return { error: "La imagen no se pudo procesar. Probá con otra foto." };
    }
    if (image.byteLength > maxImageBytes) return { error: "La foto procesada supera el tamaño permitido." };
    newPath = propertyId + "/" + randomUUID() + ".webp";
    const upload = await bucket.upload(newPath, image, { contentType: "image/webp" });
    if (upload.error) return { error: "No se pudo subir la foto." };
  }

  const cover = newPath ?? (form.has("remove_cover") ? null : oldPath);
  const row = { ...values.data, cover_path: cover, updated_at: new Date().toISOString() };
  const result = previous?.data
    ? await db.from("lite_properties").update(row).eq("id", propertyId)
      .eq("updated_at", previous.data.updated_at).select("id").maybeSingle()
    : await db.from("lite_properties").insert({ ...row, id: propertyId }).select("id").single();
  if (result.error || !result.data) {
    if (newPath) {
      const stored = await db.from("lite_properties").select("cover_path").eq("id", propertyId).maybeSingle();
      if (!stored.error && stored.data?.cover_path !== newPath) await bucket.remove([newPath]);
    }
    return { error: "No se pudo confirmar el cambio. Recargá la propiedad antes de reintentar." };
  }

  updateTag("public-listings");
  revalidatePath("/");
  revalidatePath("/propiedades/" + propertyId);
  revalidatePath("/dashboard");
  if (oldPath && oldPath !== cover) await bucket.remove([oldPath]);
  redirect("/dashboard?guardada=1");
}
