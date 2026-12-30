import Link from "next/link";
import type { ReactNode } from "react";
import { Tracker } from "@/features/analytics/tracker";
import { mapsLink, whatsappLink, type Settings } from "@/lib/site";
import { demoMode } from "@/lib/supabase";
import { BrandMark, BrandName } from "./brand-mark";
import { InstagramIcon, WhatsAppIcon } from "./icons";
import { ScrollReveals } from "./scroll-reveals";
import { SiteHeader } from "./site-header";

export function SiteShell({ settings, children, inquiryHref }: { settings: Settings; children: ReactNode; inquiryHref?: string }) {
  const wa = inquiryHref ?? whatsappLink(settings.whatsapp, "Hola, les escribo desde la web de " + settings.name + ".");
  const hours = settings.hours.split(/[·\r\n]+/u).map((line) => line.trim()).filter(Boolean);
  return (
    <div className="site">
      <a className="skip" href="#contenido">Saltar al contenido</a>
      {demoMode && <p className="demo-bar">Vista de ejemplo: conectá Supabase para ver las propiedades reales.</p>}
      <SiteHeader name={settings.name} phone={settings.phone} whatsappHref={wa} address={settings.address + ", " + settings.city} propertyPage={Boolean(inquiryHref)} />
      <main id="contenido">{children}<ScrollReveals /></main>
      <footer className="site-foot">
        <div className="wrap foot-grid">
          <div className="foot-brand">
            <p className="brand brand-lockup"><BrandMark size={88} /> <BrandName name={settings.name} /></p>
            {settings.tagline && <p className="muted">{settings.tagline}</p>}
          </div>
          <div className="foot-col">
            <p className="foot-title">Oficina</p>
            <a href={mapsLink(settings)}>{settings.address}<br />{settings.city}</a>
            {hours.length > 0 && (
              <ul className="foot-hours muted" role="list">
                {hours.map((line, index) => <li key={index}>{line}</li>)}
              </ul>
            )}
          </div>
          <div className="foot-col">
            <p className="foot-title">Contacto</p>
            <a href={wa} target="_blank" rel="noopener" aria-label={"WhatsApp " + settings.phone}><WhatsAppIcon size={15} aria-hidden="true" /> {settings.phone}</a>
            {settings.email && <a href={"mailto:" + settings.email}>{settings.email}</a>}
            {settings.instagram && <a href={"https://www.instagram.com/" + settings.instagram + "/"}><InstagramIcon size={15} /> @{settings.instagram}</a>}
          </div>
        </div>
        <div className="wrap foot-base">
          <span>© {new Date().getFullYear()} Guarnieri J.C. Inmobiliaria</span>
          <Link href="/login">Acceso del equipo</Link>
          <a href="https://ignacioweppler.dev" target="_blank" rel="noopener">
            Desarrollado por <span className="foot-credit-name">Ignacio Weppler</span>
          </a>
        </div>
      </footer>
      <Tracker />
    </div>
  );
}
