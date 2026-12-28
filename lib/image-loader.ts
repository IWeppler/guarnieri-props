"use client";

import { sizedPhoto, smallWidths } from "./photo-sizes";

/** next/image pide las fotos a Supabase en el tamaño que ya está guardado. */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  if (!src.includes("/storage/v1/object/public/gp-photos/")) return src;
  const size = smallWidths.find((available) => available >= width);
  return size ? sizedPhoto(src, size) : src;
}
