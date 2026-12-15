"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/app/components/icons";

export function PropertyPreview({ photos, title, sizes, className, placeholder, preload = false, reveal = false }: {
  photos: string[]; title: string; sizes: string; className: string; placeholder: string; preload?: boolean; reveal?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const active = index % (photos.length || 1);
  const photo = photos[active];

  function move(step: number) {
    setIndex((current) => (current + step + photos.length) % photos.length);
  }

  return (
    <div className="property-preview">
      <div className={className} data-scroll-reveal={reveal ? "image" : undefined}>
        {photo ? (
          <Image src={photo} alt={`${title}, foto ${active + 1} de ${photos.length}`}
            fill sizes={sizes} preload={preload && active === 0}
            loading={reveal && !preload ? "eager" : undefined} />
        ) : <div className="photo-empty" aria-hidden="true"><span>{placeholder}</span></div>}
      </div>
      {photos.length > 1 && (
        <div className="preview-controls">
          <button type="button" aria-label={`Foto anterior de ${title}`} onClick={() => move(-1)}>
            <ChevronLeftIcon size={20} />
          </button>
          <button type="button" aria-label={`Foto siguiente de ${title}`} onClick={() => move(1)}>
            <ChevronRightIcon size={20} />
          </button>
          <span className="preview-count" aria-live="polite">{active + 1} / {photos.length}</span>
        </div>
      )}
    </div>
  );
}
