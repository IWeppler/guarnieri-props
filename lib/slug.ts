/** Igual que public.gp_slugify en Supabase: "Casa con pileta en Fisherton" → "casa-con-pileta-en-fisherton". */
export function slugify(value: string) {
  const slug = value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "");
  return slug || "propiedad";
}
