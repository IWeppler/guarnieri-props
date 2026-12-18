"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/app/components/icons";

/**
 * Foto de la tarjeta con sus otras fotos. En la compu se pasan con las flechas;
 * en el celular, deslizando el dedo sobre la foto (sin flechas que la tapen).
 * Con swipe={false} (dentro de un carrusel) el deslizamiento queda para el carrusel.
 */
export function PropertyPreview({ photos, title, sizes, className, placeholder, preload = false, reveal = false, swipe = true }: {
  photos: string[]; title: string; sizes: string; className: string; placeholder: string; preload?: boolean; reveal?: boolean; swipe?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const active = index % (photos.length || 1);
  const photo = photos[active];
  const count = photos.length;

  function move(step: number) {
    setIndex((current) => (current + step + count) % count);
  }

  // El link de la tarjeta cubre la foto, así que el gesto se escucha en la tarjeta entera
  // y solo cuenta si empezó sobre la foto. Un deslizamiento no abre la ficha; un toque sí.
  useEffect(() => {
    const preview = root.current;
    const card = preview?.parentElement;
    if (!swipe || count < 2 || !preview || !card) return;
    let start: { x: number; y: number } | null = null;
    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      const box = preview.getBoundingClientRect();
      const inside = touch.clientX >= box.left && touch.clientX <= box.right && touch.clientY >= box.top && touch.clientY <= box.bottom;
      start = event.touches.length === 1 && inside ? { x: touch.clientX, y: touch.clientY } : null;
    };
    const onEnd = (event: TouchEvent) => {
      if (!start) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) setIndex((current) => (current + (dx < 0 ? 1 : -1) + count) % count);
    };
    card.addEventListener("touchstart", onStart, { passive: true });
    card.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      card.removeEventListener("touchstart", onStart);
      card.removeEventListener("touchend", onEnd);
    };
  }, [swipe, count]);

  return (
    <div ref={root} className={"property-preview" + (swipe ? "" : " no-swipe")}>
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
