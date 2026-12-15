"use client";

import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import { Expand, X } from "lucide-react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/app/components/icons";

export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const go = (to: number) => setIndex((to + photos.length) % photos.length);

  function touchStart(event: TouchEvent) {
    const touch = event.touches[0];
    start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function touchEnd(event: TouchEvent) {
    const origin = start.current;
    start.current = null;
    if (!origin || event.touches.length > 0) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - origin.x;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(touch.clientY - origin.y) * 1.5) {
      go(index + (dx < 0 ? 1 : -1));
    }
  }

  const controls = photos.length > 1 && <>
    <button type="button" className="gallery-nav prev" onClick={() => go(index - 1)} aria-label="Foto anterior"><ChevronLeftIcon size={22} /></button>
    <button type="button" className="gallery-nav next" onClick={() => go(index + 1)} aria-label="Foto siguiente"><ChevronRightIcon size={22} /></button>
    <span className="gallery-count" aria-live="polite">{index + 1} / {photos.length}</span>
  </>;
  const alt = title + ", foto " + (index + 1) + " de " + photos.length;
  return (
    <div className="gallery" onKeyDown={(e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") e.preventDefault();
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    }}>
      <div className="gallery-main" onTouchStart={touchStart} onTouchEnd={touchEnd}>
        <button type="button" className="gallery-open" aria-label={"Ampliar " + alt} aria-haspopup="dialog"
          onClick={() => { setExpanded(true); dialog.current?.showModal(); }}>
          <Image src={photos[index]} alt={alt} fill draggable={false}
            sizes="(max-width: 640px) calc(100vw - 2.5rem), (min-width: 1248px) 1200px, calc(100vw - 3rem)" preload={index === 0} />
          <span><Expand size={18} aria-hidden="true" /></span>
        </button>
        {controls}
      </div>
      <dialog className="gallery-dialog" ref={dialog} aria-label={"Fotos de " + title}
        onClose={() => setExpanded(false)} onTouchStart={touchStart} onTouchEnd={touchEnd}>
        {expanded && <Image src={photos[index]} alt={alt} fill sizes="100vw" loading="eager" draggable={false} />}
        <button type="button" className="gallery-close" onClick={() => dialog.current?.close()} aria-label="Cerrar galería"><X /></button>
        {controls}
      </dialog>
      {photos.length > 1 && (
        <ul className="thumbs">
          {photos.map((src, i) => (
            <li key={src}>
              <button type="button" onClick={() => setIndex(i)} aria-label={"Ver foto " + (i + 1)} aria-current={i === index}>
                <Image src={src} alt="" fill sizes="96px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
