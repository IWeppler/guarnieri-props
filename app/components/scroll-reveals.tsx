"use client";

import { useEffect } from "react";

export function ScrollReveals() {
  useEffect(() => {
    const main = document.getElementById("contenido");
    if (!main || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.revealState = "entered";
        observer.unobserve(target);
      }
    });

    function observeNewElements() {
      main?.querySelectorAll<HTMLElement>("[data-scroll-reveal]:not([data-reveal-state])").forEach((element) => {
        const belowViewport = element.getBoundingClientRect().top >= window.innerHeight;
        element.dataset.revealState = belowViewport ? "pending" : "visible";
        if (belowViewport) observer.observe(element);
      });
    }

    // Las recomendaciones pueden llegar después del primer render.
    const mutations = new MutationObserver(observeNewElements);
    observeNewElements();
    mutations.observe(main, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      main.querySelectorAll<HTMLElement>('[data-reveal-state="pending"]').forEach((element) => {
        delete element.dataset.revealState;
      });
    };
  }, []);

  return null;
}
