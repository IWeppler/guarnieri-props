"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import sharp from "sharp";
import { z } from "zod";
import type { FormResult } from "@/lib/form-result";
import { withSizes } from "@/lib/photo-sizes";
import { parsePrice } from "@/lib/price";
import { savePhotoSizes } from "@/lib/save-photo-sizes";
import { adminDb, demoMode, requireAdmin } from "@/lib/supabase";
import { kinds, operations, statuses } from "./data";

type Keys<T> = [keyof T & string, ...(keyof T & string)[]];
const keys = <T extends object>(o: T) => Object.keys(o) as Keys<T>;

const optionalInt = z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(0).max(99).nullable());
const optionalArea = z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().positive().max(9_999_999).nullable());

const fieldsSchema = z.object({
  title: z.string().trim().min(3, "El título necesita al menos 3 letras.").max(110),
  description: z.string().trim().max(6000),
  operation: z.enum(keys(operations)),
  kind: z.enum(keys(kinds)),
  status: z.enum(keys(statuses)),
  location: z.string().trim().min(2, "Indicá la localidad o el barrio.").max(120),
  address: z.string().trim().max(160),
  price: z.preprocess((v) => (v === "" || v == null ? null : parsePrice(v)),
    z.number().positive("El precio tiene que ser mayor a cero.").max(999_999_999_999).nullable()),
  currency: z.enum(["USD", "ARS"]),
  rooms: optionalInt,
  bedrooms: optionalInt,
  bathrooms: optionalInt,
  covered_m2: optionalArea,
  total_m2: optionalArea,
  garage: z.boolean(),
  garage_spaces: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(99).nullable()),
  amenities: z.array(z.string().trim().min(1).max(40)).max(30),
  featured: z.boolean(),
  published: z.boolean(),
});

const fieldLabels: Record<string, string> = {
  title: "el título", location: "la localidad", price: "el precio", rooms: "los ambientes",
  bedrooms: "los dormitorios", bathrooms: "los baños", covered_m2: "la superficie cubierta",
  total_m2: "la superficie total", garage_spaces: "la capacidad de cochera", amenities: "las comodidades (hasta 30, de 40 letras cada una)",
};

/**
 * Deja lista una foto recién subida: genera sus tamaños chicos y, si el navegador
 * no pudo codificarla en WebP (llega como JPEG), también la convierte.
 */
async function preparePhoto(db: ReturnType<typeof adminDb>, path: string) {
  const bucket = db.storage.from("gp-photos");
  const { data, error } = await bucket.download(path);
  if (error) throw error;
  const photo = Buffer.from(await data.arrayBuffer());
  if (path.endsWith(".webp")) {
    await savePhotoSizes(bucket, path, photo);
    return path;
  }
  const webp = await sharp(photo, { limitInputPixels: 40_000_000 })
    .rotate().resize(1800, 1800, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  const target = path.replace(/\.jpg$/, ".webp");
  const upload = await bucket.upload(target, webp, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
  if (upload.error) throw upload.error;
  await savePhotoSizes(bucket, target, webp);
  await db.from("gp_photos").update({ path: target }).eq("path", path);
  await bucket.remove([path]);
  return target;
}

const demoError = { error: "Modo demostración: conectá Supabase para guardar cambios." };

function refresh(id?: string) {
  updateTag("properties");
  revalidatePath("/");
  revalidatePath("/propiedades");
  // Las fichas usan el slug en la dirección: se revalidan todas (son pocas y se regeneran a pedido).
  if (id) revalidatePath("/propiedades/[slug]", "page");
  revalidatePath("/panel", "layout");
}

/** Pide URLs firmadas para que el navegador suba las fotos directo al almacenamiento. */
export async function createUploadUrls(propertyId: string, count: number, ext: "webp" | "jpg" = "webp") {
  await requireAdmin(true);
  if (demoMode) return { error: demoError.error };
  const id = z.uuid().parse(propertyId);
  const n = z.number().int().min(1).max(12).parse(count);
  const extension = z.enum(["webp", "jpg"]).parse(ext);
  const bucket = adminDb().storage.from("gp-photos");
  const uploads = await Promise.all(Array.from({ length: n }, async () => {
    const path = id + "/" + randomUUID() + "." + extension;
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) throw new Error("No se pudo preparar la subida de fotos");
    return { path, token: data.token };
  }));
  return { uploads };
}

export async function saveProperty(propertyId: string, isNew: boolean, _: FormResult, form: FormData): Promise<FormResult> {
  await requireAdmin(true);
  if (demoMode) return demoError;
  const id = z.uuid().parse(propertyId);
  const parsed = fieldsSchema.safeParse({
    ...Object.fromEntries(["title", "description", "operation", "kind", "status", "location", "address", "price",
      "currency", "rooms", "bedrooms", "bathrooms", "covered_m2", "total_m2", "garage_spaces"].map((k) => [k, form.get(k) ?? ""])),
    garage: form.has("garage"),
    featured: form.has("featured"),
    published: form.has("published"),
    amenities: String(form.get("amenities") ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = fieldLabels[String(issue?.path[0])] ?? "los datos";
    return { error: issue?.message && !/^(Invalid|Too|Expected)/.test(issue.message) ? issue.message : "Revisá " + field + "." };
  }

  const pathPattern = new RegExp("^" + id + "/[0-9a-f-]{36}\\.(webp|jpg)$");
  const submitted = form.getAll("photos").map(String);
  if (submitted.length > 30 || submitted.some((p) => !pathPattern.test(p)) || new Set(submitted).size !== submitted.length) {
    return { error: "Las fotos no son válidas. Recargá la página y volvé a subirlas." };
  }

  const db = adminDb();
  const saved = await db.from("gp_photos").select("path").eq("property_id", id);
  if (saved.error) return { error: "No se pudieron revisar las fotos. Probá de nuevo." };
  // Las que ya estaban guardadas tienen todos sus tamaños.
  const ready = new Set(saved.data.map((p) => p.path as string).filter((path) => path.endsWith(".webp")));
  const photos = [...submitted];
  try {
    const pending = submitted.flatMap((path, i) => (ready.has(path) ? [] : [i]));
    // De a pocas, para no llenar la memoria del servidor.
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let i = pending.shift(); i !== undefined; i = pending.shift()) photos[i] = await preparePhoto(db, submitted[i]);
    }));
  } catch {
    return { error: "No se pudo preparar una de las fotos. Probá guardar de nuevo; si sigue igual, quitala y volvé a subirla." };
  }
  const now = new Date().toISOString();
  const { garage_spaces, ...fields } = parsed.data;
  const row = {
    ...fields,
    garage: fields.garage || garage_spaces !== null,
    ...(garage_spaces !== null || form.has("garage_capacity_recorded") ? { garage_spaces } : {}),
    cover_path: photos[0] ?? null,
    updated_at: now,
  };
  const missingCapacity = { error: "Falta habilitar la capacidad de cochera en la base de datos." };

  if (isNew) {
    const { error } = await db.from("gp_properties").insert({ ...row, id });
    if (error) return error.code === "PGRST204" && error.message.includes("garage_spaces")
      ? missingCapacity : { error: "No se pudo crear la propiedad." };
  } else {
    const { data, error } = await db.from("gp_properties").update(row).eq("id", id)
      .eq("updated_at", String(form.get("version") ?? "")).select("id").maybeSingle();
    if (error) return error.code === "PGRST204" && error.message.includes("garage_spaces")
      ? missingCapacity : { error: "No se pudo guardar la propiedad." };
    if (!data) return { error: "Otra persona modificó esta propiedad mientras la editabas. Recargá la página antes de guardar." };
  }

  const existing = await db.from("gp_photos").select("path").eq("property_id", id);
  if (existing.error) return { error: "La propiedad se guardó, pero no se pudieron actualizar las fotos." };
  const removed = existing.data.map((p) => p.path).filter((p) => !photos.includes(p));
  if (photos.length) {
    const { error } = await db.from("gp_photos").upsert(
      photos.map((path, position) => ({ property_id: id, path, position })), { onConflict: "path" });
    if (error) return { error: "La propiedad se guardó, pero no se pudieron guardar las fotos." };
  }
  if (removed.length) {
    await db.from("gp_photos").delete().eq("property_id", id).in("path", removed);
    await db.storage.from("gp-photos").remove(removed.flatMap(withSizes));
  }

  refresh(id);
  // Un borrador no tiene ficha pública: no se ofrece el enlace.
  redirect("/panel/propiedades?guardada=" + (row.published ? id : "borrador"));
}

export async function setPublished(propertyId: string, published: boolean) {
  await requireAdmin(true);
  if (demoMode) return;
  const id = z.uuid().parse(propertyId);
  const { error } = await adminDb().from("gp_properties")
    .update({ published, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error("No se pudo cambiar la publicación");
  refresh(id);
}

async function removeProperty(id: string) {
  const db = adminDb();
  const photos = await db.from("gp_photos").select("path").eq("property_id", id);
  const { error } = await db.from("gp_properties").delete().eq("id", id);
  if (error) return false;
  if (photos.data?.length) await db.storage.from("gp-photos").remove(photos.data.flatMap((p) => withSizes(p.path)));
  refresh(id);
  return true;
}

export async function deleteProperty(propertyId: string, _: FormResult, form: FormData): Promise<FormResult> {
  await requireAdmin(true);
  if (demoMode) return demoError;
  if (!form.has("confirm")) return { error: "Marcá la casilla para confirmar." };
  const id = z.uuid().parse(propertyId);
  if (!(await removeProperty(id))) return { error: "No se pudo eliminar la propiedad." };
  redirect("/panel/propiedades?eliminada=1");
}

/** Borrado desde el listado: la confirmación la pide el diálogo. */
export async function deletePropertyFromList(propertyId: string): Promise<{ error?: string }> {
  await requireAdmin(true);
  if (demoMode) return demoError;
  const id = z.uuid().parse(propertyId);
  return (await removeProperty(id)) ? {} : { error: "No se pudo eliminar la propiedad." };
}
