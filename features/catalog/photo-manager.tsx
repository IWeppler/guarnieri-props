"use client";

import { createClient } from "@supabase/supabase-js";
import { useRef, useState } from "react";
import { preferredType, shrinkImage } from "@/lib/shrink-image";
import { createUploadUrls } from "./actions";

type Item = { path: string; url: string };

const maxSide = 1800;
const maxPhotos = 30;
/** Cuántas fotos se procesan a la vez: más satura la memoria de un celular con fotos grandes. */
const parallel = 3;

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
    const chosen = Array.from(files);
    const list = chosen.slice(0, Math.max(0, maxPhotos - items.length));
    if (!list.length) return setError("Cada propiedad admite hasta " + maxPhotos + " fotos. Quitá alguna para agregar otras.");
    setError(null);
    const failed: string[] = [];
    let done = 0;
    setBusy("Subiendo 1 de " + list.length + "…");
    try {
      const type = preferredType();
      const storage = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
        .storage.from("gp-photos");
      for (let start = 0; start < list.length; start += 12) {
        const batch = list.slice(start, start + 12);
        const signed = await createUploadUrls(propertyId, batch.length, type === "image/webp" ? "webp" : "jpg");
        if ("error" in signed) throw new Error(signed.error);
        const added: (Item | null)[] = batch.map(() => null);
        let next = 0;
        const worker = async () => {
          while (next < batch.length) {
            const i = next++;
            const { path, token } = signed.uploads[i];
            try {
              const blob = await shrinkImage(batch[i], maxSide, type, 0.8);
              const { error } = await storage.uploadToSignedUrl(path, token, blob, { contentType: type });
              if (error) throw error;
              added[i] = { path, url: publicBase + path };
            } catch {
              failed.push(batch[i].name);
            }
            done++;
            if (done < list.length) setBusy("Subiendo " + (done + 1) + " de " + list.length + "…");
          }
        };
        await Promise.all(Array.from({ length: Math.min(parallel, batch.length) }, worker));
        setItems((current) => [...current, ...added.filter((x): x is Item => x !== null)]);
      }
      const notes: string[] = [];
      if (failed.length) notes.push("No se pudieron leer: " + failed.join(", ") + ". Probá con esas fotos en JPG o PNG.");
      if (chosen.length > list.length) notes.push("Se agregaron " + list.length + " de las " + chosen.length + " fotos elegidas: cada propiedad admite hasta " + maxPhotos + ".");
      if (notes.length) setError(notes.join(" "));
    } catch (e) {
      setError(e instanceof Error && e.message.startsWith("Modo") ? e.message : "Se cortó la subida. Las fotos que llegaron quedan en la lista; revisá la conexión y agregá las que faltan.");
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
    <fieldset className="photos" aria-busy={Boolean(busy)}>
      <legend>Fotos</legend>
      <p className="hint">La primera foto es la portada del catálogo. Podés subir hasta 30, varias juntas y del peso que sean (JPG, PNG o WebP): se achican solas antes de subir.</p>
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
