// Achica fotos en el navegador antes de subirlas, así el peso original de la foto
// (las de celular suelen pasar los 5 MB) nunca llega al servidor.

export type ShrunkType = "image/webp" | "image/jpeg";

let webpSupport: boolean | undefined;

/** Safari viejo no sabe codificar WebP desde un canvas: en ese caso se usa JPEG. */
export function preferredType(): ShrunkType {
  if (webpSupport === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    webpSupport = canvas.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpSupport ? "image/webp" : "image/jpeg";
}

/** Devuelve la foto con su lado mayor en `maxSide` píxeles como máximo. Falla si el navegador no puede leerla. */
export async function shrinkImage(file: File, maxSide: number, type: ShrunkType = preferredType(), quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  if (type === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  canvas.width = canvas.height = 0; // libera la memoria del canvas enseguida (importa en celulares)
  if (!blob || blob.type !== type) throw new Error("encode");
  return blob;
}
