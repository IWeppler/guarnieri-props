import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClockIcon, InstagramIcon, MailIcon, PinIcon, WhatsAppIcon } from "@/app/components/icons";
import { SiteShell } from "@/app/components/site-shell";
import { getShowcase, getLatest, getLocations } from "@/features/catalog/data";
import { HeroWindow } from "@/features/catalog/hero-window";
import { PropertyCard } from "@/features/catalog/property-card";
import { SearchForm } from "@/features/catalog/search-form";
import { InquiryForm } from "@/features/contact/inquiry-form";
import { TeamPhoto } from "@/features/contact/team-photo";
import { getSettings, mapsLink, siteUrl, whatsappLink } from "@/lib/site";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const title = settings.name + " | Inmobiliaria en Marcos Paz";
  const description = "Propiedades en venta y alquiler en Marcos Paz y Zona Oeste. Encontrá casas, terrenos y quintas, coordiná una visita o pedí una tasación.";
  return {
    title: { absolute: title }, description, alternates: { canonical: "/" },
    openGraph: { type: "website", locale: "es_AR", siteName: settings.name, url: "/", title, description, images: ["/logo.png"] },
    twitter: { card: "summary", title, description, images: ["/logo.png"] },
  };
}

const shortcuts = [
  { href: "/propiedades?tipo=casa&operacion=venta", label: "Casas en venta" },
  { href: "/propiedades?tipo=terreno", label: "Terrenos y lotes" },
  { href: "/propiedades?tipo=quinta", label: "Casas quinta" },
  { href: "/propiedades?operacion=alquiler", label: "Alquileres" },
];

const appraisalSteps = [
  { title: "Tasamos", text: "Visitamos la propiedad y te damos un valor según lo que se vende y alquila en la zona." },
  { title: "Publicamos", text: "Sacamos las fotos y la publicamos en esta web y en nuestro Instagram." },
  { title: "Mostramos", text: "Atendemos las consultas y coordinamos las visitas con interesados reales." },
  { title: "Firmamos", text: "Te acompañamos con la documentación hasta la escritura o el contrato." },
];

export default async function Home() {
  const [settings, showcase, latest, locations] = await Promise.all([getSettings(), getShowcase(), getLatest(), getLocations()]);
  const shown = new Set(showcase.map((p) => p.id));
  const recent = latest.filter((p) => !shown.has(p.id)).slice(0, 6);
  const local = locations.some(({ name }) => name.split(",").some((part) => part.trim().toLowerCase() === "marcos paz"));
  const place = settings.address + ", " + settings.city;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "@id": siteUrl + "/#inmobiliaria",
    name: settings.name,
    url: siteUrl + "/",
    image: siteUrl + "/logo.png",
    description: settings.tagline,
    ...(settings.email ? { email: settings.email } : {}),
    telephone: "+" + settings.whatsapp,
    address: { "@type": "PostalAddress", streetAddress: settings.address, addressLocality: "Marcos Paz", addressRegion: "Buenos Aires", addressCountry: "AR" },
    ...(settings.instagram ? { sameAs: ["https://www.instagram.com/" + settings.instagram + "/"] } : {}),
  };

  return (
    <SiteShell settings={settings}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <section className="hero wrap">
        <div className="hero-top">
          <h1>{local ? "Encontrá tu lugar en Marcos Paz" : "Propiedades en venta y alquiler"}</h1>
          <div className="hero-side">
            <p className="lede">Buscá por barrio o localidad. Si querés conocer una propiedad, coordinamos la visita con vos.</p>
            <a className="hero-office" href={mapsLink(settings)}><PinIcon size={16} /> {settings.address}, {settings.city.split(",")[0]}</a>
          </div>
        </div>
        <SearchForm locations={locations} />
        <HeroWindow properties={showcase} />
      </section>

      <section className="wrap block">
        {recent.length > 0 && <>
          <div className="block-head">
            <h2>Recién ingresadas</h2>
            <Link href="/propiedades" className="text-link">Ver todas las propiedades</Link>
          </div>
          <div className="cards">{recent.map((p) => <PropertyCard key={p.id} property={p} />)}</div>
        </>}
        {!latest.length && (
          <p className="empty">Estamos cargando nuevas propiedades. Mientras tanto, <a href={whatsappLink(settings.whatsapp, "Hola, ¿qué propiedades tienen disponibles?")} target="_blank" rel="noopener">consultanos por WhatsApp</a>.</p>
        )}
        <nav className="shortcuts" aria-label="Búsquedas frecuentes">
          {shortcuts.map((s) => <Link key={s.href} href={s.href}>{s.label}</Link>)}
        </nav>
      </section>

      <section id="tasaciones" className="appraise" aria-labelledby="tasaciones-titulo">
        <div className="wrap">
          <div className="appraise-head">
            <div>
              <h2 id="tasaciones-titulo" data-scroll-reveal="text">¿Querés vender o alquilar tu propiedad?</h2>
              <p>Te acompañamos desde la tasación hasta la firma. También podés acercarte a nuestra oficina en {place}.</p>
            </div>
            <div className="appraise-cta">
              <a className="btn" href={whatsappLink(settings.whatsapp, "Hola, quiero tasar mi propiedad.")} target="_blank" rel="noopener"><WhatsAppIcon size={18} /> Pedir una tasación</a>
              <a className="appraise-phone" href={"tel:+" + settings.whatsapp}>o llamanos al {settings.phone}</a>
            </div>
          </div>
          <Suspense fallback={null}><TeamPhoto name={settings.name} /></Suspense>
          <ol className="steps">
            {appraisalSteps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="contacto" className="wrap block contact">
        <div className="contact-info">
          <h2 data-scroll-reveal="text">Visitanos o escribinos</h2>
          {settings.about && <p className="about">{settings.about}</p>}
          <ul className="contact-list">
            <li><PinIcon size={18} /><a href={mapsLink(settings)}>{place}</a></li>
            <li><WhatsAppIcon size={18} /><a href={whatsappLink(settings.whatsapp)} target="_blank" rel="noopener">{settings.phone}</a></li>
            {settings.email && <li><MailIcon size={18} /><a href={"mailto:" + settings.email}>{settings.email}</a></li>}
            {settings.hours && <li><ClockIcon size={18} /><span>{settings.hours}</span></li>}
            {settings.instagram && <li><InstagramIcon size={18} /><a href={"https://www.instagram.com/" + settings.instagram + "/"}>@{settings.instagram}</a></li>}
          </ul>
          <iframe className="map" title={"Mapa: " + place} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
            src={"https://www.google.com/maps?q=" + encodeURIComponent(place + ", Argentina") + "&output=embed"} />
        </div>
        <div className="contact-form">
          <h3>Dejanos tu consulta</h3>
          <InquiryForm />
        </div>
      </section>
    </SiteShell>
  );
}
