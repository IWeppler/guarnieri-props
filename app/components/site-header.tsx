"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandMark, BrandName } from "./brand-mark";
import { PinIcon, WhatsAppIcon } from "./icons";

const links = [
  { href: "/propiedades", label: "Propiedades" },
  { href: "/#tasaciones", label: "Tasaciones" },
  { href: "/#contacto", label: "Contacto" },
];

export function SiteHeader({ name, phone, whatsappHref, address, propertyPage }: {
  name: string; phone: string; whatsappHref: string; address: string;
  propertyPage: boolean;
}) {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const path = usePathname();

  // Se esconde al bajar y vuelve a aparecer apenas se sube un poco.
  useEffect(() => {
    last.current = window.scrollY;
    function onScroll() {
      const y = Math.max(window.scrollY, 0);
      const delta = y - last.current;
      if (y < 80) setHidden(false);
      else if (delta > 6) setHidden(true);
      else if (delta < -6) setHidden(false);
      if (Math.abs(delta) > 6) last.current = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [path]);

  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className={"site-head" + (hidden && !open ? " is-hidden" : "") + (open ? " is-open" : "")}>
      <div className="wrap head-row">
        <Link href="/" className="brand brand-lockup" onClick={() => setOpen(false)}>
          <BrandMark />
          <BrandName name={name} />
        </Link>
        <nav className="site-nav" aria-label="Principal">
          {links.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
        </nav>
        {!propertyPage && (
          <a className="btn btn-wa head-wa" href={whatsappHref} target="_blank" rel="noopener" aria-label={"Escribinos por WhatsApp" + (phone ? " al " + phone : "")}>
            <WhatsAppIcon size={18} />
            <span className="head-wa-phone" aria-hidden="true">{phone || "WhatsApp"}</span>
            <span className="head-wa-short" aria-hidden="true">WhatsApp</span>
          </a>
        )}
        <button type="button" className="burger" aria-expanded={open} aria-controls="menu-movil"
          aria-label={open ? "Cerrar menú" : "Abrir menú"} onClick={() => setOpen((o) => !o)}>
          <span /><span />
        </button>
      </div>
      <div id="menu-movil" className={"mobile-menu" + (open ? " open" : "")} inert={!open}>
        <nav aria-label="Menú">
          {links.map((l, i) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} style={{ transitionDelay: 60 + i * 40 + "ms" }}>{l.label}</Link>
          ))}
        </nav>
        <div className="mobile-foot">
          <a className="btn btn-wa wide" href={whatsappHref} target="_blank" rel="noopener" onClick={() => setOpen(false)}><WhatsAppIcon size={20} /> Escribinos por WhatsApp</a>
          <p className="muted"><PinIcon size={16} /> {address}</p>
        </div>
      </div>
    </header>
  );
}
