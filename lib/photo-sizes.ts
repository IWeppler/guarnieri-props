// Cada foto se guarda en 4 tamaños: la original ("foto.webp", 1800 px o más) y estas
// copias más chicas ("foto-640.webp"). Así Supabase las sirve directo, sin que Vercel las transforme.

export const smallWidths = [256, 640, 1200] as const;

/** Ruta o dirección de la copia de ese ancho. Conserva el ?v= de las fotos del sitio. */
export function sizedPhoto(src: string, width: number) {
  return src.replace(/\.webp(?=$|\?)/, "-" + width + ".webp");
}

/** La foto y todas sus copias: para borrarlas juntas. */
export function withSizes(path: string) {
  return [path, ...smallWidths.map((width) => sizedPhoto(path, width))];
}
