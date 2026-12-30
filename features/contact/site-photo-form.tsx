"use client";

import Image from "next/image";
import { useActionState, type ReactNode } from "react";
import type { FormResult } from "@/lib/form-result";
import { useKeptForm } from "@/lib/use-kept-form";
import { shrinkImage } from "@/lib/shrink-image";
import { saveSitePhoto } from "./actions";
import { sitePhotos, type SitePhotoKind } from "./site-photo-kinds";

/**
 * La foto se achica en el navegador antes de enviarse, así cualquier foto
 * (aunque pese 15 MB) llega liviana. Si algo falla, el formulario muestra el error y sigue usable.
 */
export function SitePhotoForm({ kind, src, title, hint }: { kind: SitePhotoKind; src: string | null; title: string; hint: ReactNode }) {
  const [state, submit, pending] = useActionState(async (previous: FormResult, form: FormData): Promise<FormResult> => {
    const file = form.get("photo");
    if (file instanceof File && file.size) {
      try {
        const blob = await shrinkImage(file, sitePhotos[kind].width);
        form.set("photo", new File([blob], "foto." + (blob.type === "image/webp" ? "webp" : "jpg"), { type: blob.type }));
      } catch {
        return { error: "No pudimos leer \"" + file.name + "\". Probá con esa foto en JPG o PNG." };
      }
    }
    try {
      return await saveSitePhoto(kind, previous, form);
    } catch {
      return { error: "No se pudo guardar la foto. Revisá la conexión y probá de nuevo." };
    }
  }, {});
  const form = useKeptForm(state, submit);

  return (
    <form {...form} className="form property-form">
      <section className="form-block">
        <h2>{title}</h2>
        <p className="muted">{hint} Elegí una foto {kind === "portada-mobile" ? "vertical" : "horizontal"} (JPG, PNG o WebP); si es pesada, se achica sola antes de subir.</p>
        {src && <>
          <Image src={src} alt="Foto publicada" width={kind === "portada-mobile" ? 180 : 320} height={160} unoptimized className="team-preview" />
          <label><span><input type="checkbox" name="remove" /> Quitar la foto publicada</span></label>
        </>}
        <label>Elegir foto
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/avif" required={!src} />
        </label>
      </section>
      {state.error && <p role="alert" className="feedback error">{state.error}</p>}
      {state.success && <p role="status" className="feedback">{state.success}</p>}
      <button type="submit" disabled={pending}>{pending ? "Subiendo…" : "Guardar foto"}</button>
    </form>
  );
}
