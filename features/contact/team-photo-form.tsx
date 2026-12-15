"use client";

import Image from "next/image";
import { ActionForm } from "@/app/components/action-form";
import { saveTeamPhoto } from "./actions";

export function TeamPhotoForm({ src }: { src: string | null }) {
  return (
    <ActionForm action={saveTeamPhoto} label="Guardar foto" className="form property-form">
      <section className="form-block">
        <h2>Foto del equipo o del local</h2>
        <p className="muted">Se publica en Tasaciones. Elegí una foto horizontal en JPG, PNG o WebP de hasta 3 MB.</p>
        {src && <>
          <Image src={src} alt="Foto publicada" width={320} height={160} unoptimized className="team-preview" />
          <label><span><input type="checkbox" name="remove" /> Quitar la foto publicada</span></label>
        </>}
        <label>Elegir foto
          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required={!src}
            onChange={(event) => {
              const input = event.currentTarget;
              input.setCustomValidity((input.files?.[0]?.size ?? 0) > 3 * 1024 * 1024 ? "Elegí una foto de hasta 3 MB." : "");
              input.reportValidity();
            }} />
        </label>
      </section>
    </ActionForm>
  );
}
