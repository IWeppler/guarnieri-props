"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LuHouse, LuLayoutDashboard, LuMessageSquare, LuPanelLeftClose, LuPanelLeftOpen, LuSettings } from "react-icons/lu";
import { BrandMark } from "@/app/components/brand-mark";
import { SIDEBAR_COOKIE } from "./sidebar-cookie";

const items = [
  { href: "/panel", label: "Resumen", icon: LuLayoutDashboard },
  { href: "/panel/propiedades", label: "Propiedades", icon: LuHouse },
  { href: "/panel/consultas", label: "Consultas", icon: LuMessageSquare },
  { href: "/panel/sitio", label: "Datos del sitio", icon: LuSettings },
];

export function PanelSidebar({ unread, initialCollapsed, footer }: { unread: number; initialCollapsed: boolean; footer: ReactNode }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = SIDEBAR_COOKIE + "=" + (next ? "1" : "0") + "; path=/panel; max-age=31536000; samesite=lax";
  }

  return (
    <aside className="panel-side" data-collapsed={collapsed || undefined}>
      <div className="panel-side-head">
        <Link href="/panel" className="brand brand-lockup" aria-label="Guarnieri, panel">
          <BrandMark size={36} />
          <span className="panel-brand-label">Guarnieri<small>Panel</small></span>
        </Link>
        <button type="button" className="panel-toggle" onClick={toggle} aria-expanded={!collapsed}
          aria-label={collapsed ? "Expandir menú" : "Contraer menú"} title={collapsed ? "Expandir menú" : "Contraer menú"}>
          {collapsed ? <LuPanelLeftOpen size={18} /> : <LuPanelLeftClose size={18} />}
        </button>
      </div>
      <nav className="panel-nav" aria-label="Panel">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/panel" ? path === "/panel" : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} title={collapsed ? label : undefined}>
              <Icon size={18} aria-hidden="true" />
              <span className="nav-label">{label}</span>
              {href === "/panel/consultas" && unread > 0 && <span className="badge" aria-label={unread + " sin leer"}>{unread}</span>}
            </Link>
          );
        })}
      </nav>
      {footer}
    </aside>
  );
}
