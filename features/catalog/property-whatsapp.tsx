"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const subscribe = () => () => {};

/** En un dominio público se comparte el origen que el visitante pudo abrir. */
export function PropertyWhatsApp({ href, siteUrl, children, className, share }: {
  href: string; siteUrl: string; children: ReactNode; className: string; share?: boolean;
}) {
  const origin = useSyncExternalStore(subscribe,
    () => location.protocol === "https:" ? location.origin : siteUrl,
    () => siteUrl);
  return (
    <a className={className} href={href.replace(encodeURIComponent(siteUrl + "/"), encodeURIComponent(origin + "/"))}
      target="_blank" rel="noopener" data-share={share || undefined}>
      {children}
    </a>
  );
}
