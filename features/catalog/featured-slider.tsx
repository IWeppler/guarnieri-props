"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/app/components/icons";

/**
 * Carrusel de "Propiedades destacadas": en la compu se pasa con las flechas,
 * en el celular deslizando. Cada paso avanza lo que entra en pantalla.
 */
export function FeaturedSlider({ head, children }: { head: ReactNode; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => setEdges({
      start: el.scrollLeft <= 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
    });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  function go(direction: 1 | -1) {
    const el = track.current;
    const item = el?.firstElementChild as HTMLElement | null;
    if (!el || !item) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const step = item.offsetWidth + gap;
    const perView = Math.max(1, Math.floor((el.clientWidth + gap) / step));
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * perView * step, behavior: smooth ? "smooth" : "auto" });
  }

  const scrollable = !(edges.start && edges.end);
  return (
    <>
      <div className="window-head">
        {head}
        {scrollable && (
          <div className="slider-nav">
            <button type="button" aria-label="Ver propiedades anteriores" disabled={edges.start} onClick={() => go(-1)}>
              <ChevronLeftIcon size={20} />
            </button>
            <button type="button" aria-label="Ver más propiedades" disabled={edges.end} onClick={() => go(1)}>
              <ChevronRightIcon size={20} />
            </button>
          </div>
        )}
      </div>
      <ul ref={track} className="window-row">{children}</ul>
    </>
  );
}
