import type { SupabaseClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { sizedPhoto, smallWidths } from "./photo-sizes.ts";

/** Genera y sube las copias chicas de una foto. Falla si alguna no se pudo guardar. */
export async function savePhotoSizes(bucket: ReturnType<SupabaseClient["storage"]["from"]>, path: string, photo: Buffer, cacheControl = "31536000") {
  await Promise.all(smallWidths.map(async (width) => {
    const small = await sharp(photo, { limitInputPixels: 40_000_000 })
      .rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
    const { error } = await bucket.upload(sizedPhoto(path, width), small, { contentType: "image/webp", cacheControl, upsert: true });
    if (error) throw error;
  }));
}
