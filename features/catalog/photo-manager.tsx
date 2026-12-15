"use client";

import { createClient } from "@supabase/supabase-js";
import { useRef, useState } from "react";
import { createUploadUrls } from "./actions";

type Item = { path: string; url: string };

const maxSide = 1800;
const maxPhotos = 30;

let webpSupport: boolean | undefined;

/** Safari viejo no sabe codificar WebP desde un canvas: en ese caso se sube JPEG y el servidor lo convierte. */
function canEncodeWebp() {
  if (webpSupport === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    webpSupport = canvas.toDataURL("image/webp").startsWith("data:image/webp");
  }
  return webpSupport;
}

/** Achica la foto en el navegador y la pasa a WebP para que suba rápido y pese poco. */
async function shrink(file: File, type: "image/webp" | "image/jpeg"): Promise<Blob> {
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
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.8));
  if (!blob || blob.type !== type) throw new Error("encode");
  return blob;
}

export function PhotoManager({ propertyId, initial, publicBase }: {
  propertyId: string;
  initial: Item[];
  publicBase: string;
}) {
  const [items, setItems] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, Math.max(0, maxPhotos - items.length));
    if (!list.length) return setError("Cada propiedad admite hasta " + maxPhotos + " fotos.");
    setError(null);
    const failed: string[] = [];
    try {
      for (let start = 0; start < list.length; start += 12) {
        const batch = list.slice(start, start + 12);
        setBusy("Subiendo " + (start + 1) + " de " + list.length + "…");
        const type = canEncodeWebp() ? "image/webp" : "image/jpeg";
        const signed = await createUploadUrls(propertyId, batch.length, type === "image/webp" ? "webp" : "jpg");
        if ("error" in signed) throw new Error(signed.error);
        const storage = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
          .storage.from("gp-photos");
        const added = await Promise.all(batch.map(async (file, i) => {
          const { path, token } = signed.uploads[i];
          try {
            const blob = await shrink(file, type);
            const { error } = await storage.uploadToSignedUrl(path, token, blob, { contentType: type });
            if (error) throw error;
            return { path, url: publicBase + path };
          } catch {
            failed.push(file.name);
            return null;
          }
        }));
        setItems((current) => [...current, ...added.filter((x): x is Item => x !== null)]);
      }
      if (failed.length) setError("No se pudieron subir: " + failed.join(", ") + ". Probá con fotos JPG o PNG.");
    } catch (e) {
      setError(e instanceof Error && e.message.startsWith("Modo") ? e.message : "No se pudieron subir las fotos. Revisá la conexión y volvé a intentar.");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  function move(index: number, to: number) {
    setItems((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  return (
    <fieldset className="photos">
      <legend>Fotos</legend>
      <p className="hint">La primera foto es la portada del catálogo. Podés subir varias juntas (JPG, PNG o WebP); se achican y se guardan en WebP automáticamente.</p>
      {items.map((item) => <input key={item.path} type="hidden" name="photos" value={item.path} />)}
      {items.length > 0 && (
        <ol className="photo-grid">
          {items.map((item, i) => (
            <li key={item.path} className={i === 0 ? "is-cover" : undefined}>
              <img src={item.url} alt={"Foto " + (i + 1)} loading="lazy" />
              {i === 0 && <span className="cover-tag">Portada</span>}
              <div className="photo-actions">
                {i > 0 && <button type="button" className="mini" onClick={() => move(i, 0)}>Usar de portada</button>}
                {i > 0 && <button type="button" className="mini" aria-label="Mover antes" onClick={() => move(i, i - 1)}>‹</button>}
                {i < items.length - 1 && <button type="button" className="mini" aria-label="Mover después" onClick={() => move(i, i + 1)}>›</button>}
                <button type="button" className="mini danger" onClick={() => setItems((c) => c.filter((x) => x.path !== item.path))}>Quitar</button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <label className="upload">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/avif" multiple
          disabled={Boolean(busy)} onChange={(e) => add(e.target.files)} />
        <span>{busy ?? (items.length ? "Agregar más fotos" : "Elegir fotos")}</span>
      </label>
      {error && <p role="alert" className="feedback error">{error}</p>}
      {items.length > 0 && <p className="hint">Los cambios en las fotos se aplican al guardar la propiedad.</p>}
    </fieldset>
  );
}
