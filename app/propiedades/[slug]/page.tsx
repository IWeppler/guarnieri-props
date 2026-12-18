import type { Metadata } from "next";
import { LuShare2 } from "react-icons/lu";
import { notFound, permanentRedirect } from "next/navigation";
import { cache, Suspense } from "react";
import { PhoneIcon, WhatsAppIcon } from "@/app/components/icons";
import { SiteShell } from "@/app/components/site-shell";
import { Amenities } from "@/features/catalog/amenities";
import { coverPath, formatPrice, getPublicProperty, getRelatedProperties, kinds, photoUrl, type Property } from "@/features/catalog/data";
import { Gallery } from "@/features/catalog/gallery";
import { PropertyBreadcrumb, Trail } from "@/features/catalog/property-breadcrumb";
import { PropertyWhatsApp } from "@/features/catalog/property-whatsapp";
import { Badges, PhotoOrPlaceholder, PropertyCard } from "@/features/catalog/property-card";
import { PropertyFacts } from "@/features/catalog/property-facts";
import { InquiryForm } from "@/features/contact/inquiry-form";
import { getSettings, siteUrl, whatsappLink } from "@/lib/site";

export const revalidate = 60;

const load = cache(async (slug: string) => {
  const property = await getPublicProperty(slug);
  if (!property) notFound();
  // Los links viejos (/propiedades/<id>) llevan a la dirección actual.
  if (property.slug !== slug) permanentRedirect("/propiedades/" + property.slug);
  return property;
});

export async function generateMetadata({ params }: PageProps<"/propiedades/[slug]">): Promise<Metadata> {
  const [property, settings] = await Promise.all([load((await params).slug), getSettings()]);
  const cover = coverPath(property);
  const title = property.title;
  const description = propertyDescription(property);
  const canonical = "/propiedades/" + property.slug;
  const images = [cover ? photoUrl(cover) : "/logo.png"];
  return {
    title, description, alternates: { canonical },
    openGraph: { type: "website", locale: "es_AR", siteName: settings.name, url: canonical, title, description, images },
    twitter: { card: cover ? "summary_large_image" : "summary", title, description, images },
  };
}

function propertyDescription(property: Property) {
  const operation = { venta: "en venta", alquiler: "en alquiler", temporario: "en alquiler temporario" }[property.operation];
  const status = { disponible: "", reservada: "Reservada", vendida: "Vendida", alquilada: "Alquilada" }[property.status];
  const description = [status, `${kinds[property.kind]} ${operation} en ${property.location}`, property.price === null ? "" : formatPrice(property.price, property.currency), property.description]
    .filter(Boolean).join(". ").replace(/\s+/g, " ").trim();
  return description.length <= 160 ? description : description.slice(0, 159).replace(/\s+\S*$/, "") + "…";
}

async function RelatedProperties({ property }: { property: Property }) {
  const related = await getRelatedProperties(property).catch(() => []);
  if (!related.length) return null;
  return (
    <section className="related-properties" aria-labelledby="related-title">
      <div className="block-head">
        <h2 id="related-title">También te puede interesar</h2>
      </div>
      <div className="cards">{related.map((item) => <PropertyCard key={item.id} property={item} />)}</div>
    </section>
  );
}

export default async function PropertyPage({ params }: PageProps<"/propiedades/[slug]">) {
  const { slug } = await params;
  const [property, settings] = await Promise.all([load(slug), getSettings()]);
  const photos = property.gp_photos.map((p) => photoUrl(p.path));
  const url = siteUrl + "/propiedades/" + property.slug;
  const cover = coverPath(property);
  const listingSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateListing", "@id": url + "#ficha", url, name: property.title,
        description: propertyDescription(property), inLanguage: "es-AR", datePosted: property.created_at, dateModified: property.updated_at,
        ...(cover ? { image: [...new Set([photoUrl(cover), ...photos])] } : {}),
        publisher: { "@type": "RealEstateAgent", "@id": siteUrl + "/#inmobiliaria", name: settings.name },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: siteUrl + "/" },
          { "@type": "ListItem", position: 2, name: "Propiedades", item: siteUrl + "/propiedades" },
          { "@type": "ListItem", position: 3, name: property.title, item: url },
        ],
      },
    ],
  };
  const reserved = property.status === "reservada";
  const closed = property.status === "vendida" || property.status === "alquilada";
  const message = reserved ? "Hola, ¿me avisan si vuelve a estar disponible “" + property.title + "”?"
    : closed ? "Hola, ¿tienen opciones similares a “" + property.title + "”?" : "Hola, me interesa “" + property.title + "”.";
  const inquiryHref = whatsappLink(settings.whatsapp, message + " " + url);
  const address = [property.address, property.location].filter(Boolean).join(", ");
  const inquiryLabel = reserved ? "Avisame si se libera"
    : closed ? "Consultar por similares" : property.kind === "casa" ? "Consultar por esta casa" : "Consultar por WhatsApp";
  // Pasa por /wa para que la visita de quien lo recibe cuente como llegada desde WhatsApp.
  const shareHref = "https://wa.me/?text=" + encodeURIComponent("Mirá esta propiedad de " + settings.name + ": " + property.title + " " + siteUrl + "/wa/propiedades/" + property.slug);

  return (
    <SiteShell settings={settings} inquiryHref={inquiryHref}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listingSchema).replace(/</g, "\\u003c") }} />
      <div className="wrap detail">
        <Suspense fallback={<Trail title={property.title} />}>
          <PropertyBreadcrumb id={property.id} title={property.title} />
        </Suspense>

        <header className="detail-head">
          <div>
            <Badges property={property} inline />
            <h1>{property.title}</h1>
            <p className="detail-place">{address}</p>
          </div>
          <div className="detail-price">
            <p>{formatPrice(property.price, property.currency)}
              {property.operation === "alquiler" && property.price !== null && <small> por mes</small>}
            </p>
          </div>
        </header>

        {photos.length ? <Gallery key={property.id} photos={photos} title={property.title} /> : (
          <div className="gallery-main"><PhotoOrPlaceholder property={property} path={coverPath(property)} sizes="(max-width: 640px) calc(100vw - 2.5rem), (min-width: 1248px) 1200px, calc(100vw - 3rem)" /></div>
        )}

        <div className="detail-grid">
          <div className="detail-main">
            <PropertyFacts property={property} />

            {property.description && <section className="prose"><h2 data-scroll-reveal="text">Descripción</h2><p>{property.description}</p></section>}

            {property.amenities.length > 0 && <Amenities amenities={property.amenities} />}
          </div>

          <aside className="detail-side">
            <div className="side-card">
              {reserved && <p className="side-note">Esta propiedad está reservada. Podés pedir que te avisemos si se libera.</p>}
              {closed && <p className="side-note">Esta propiedad ya no está disponible. Escribinos y te mostramos opciones parecidas.</p>}
              {/* En el celular este bloque queda fijo al pie de la pantalla. */}
              <div className="detail-action">
                <PropertyWhatsApp href={inquiryHref} siteUrl={siteUrl} className="btn btn-wa wide">
                  <WhatsAppIcon size={20} /> {inquiryLabel}
                </PropertyWhatsApp>
              </div>
              <a className="btn btn-ghost wide" href={"tel:+" + settings.whatsapp}><PhoneIcon size={18} /> Llamar al {settings.phone}</a>
              <details className="side-form">
                <summary>Prefiero dejar mis datos</summary>
                <InquiryForm propertyId={property.id} message={message} />
              </details>
            </div>
            <PropertyWhatsApp className="share-link" href={shareHref} siteUrl={siteUrl} share>
              <LuShare2 size={16} aria-hidden="true" /> Compartir por WhatsApp
            </PropertyWhatsApp>
          </aside>

          <section className="prose detail-location">
            <h2 data-scroll-reveal="text">Ubicación</h2>
            {!property.address && <p className="location-note">Ubicación aproximada por localidad.</p>}
            <iframe className="map" title={"Mapa de " + property.location} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
              src={"https://www.google.com/maps?q=" + encodeURIComponent(address + ", Argentina") + "&output=embed"} />
          </section>
        </div>

        <Suspense fallback={null}>
          <RelatedProperties property={property} />
        </Suspense>
      </div>
    </SiteShell>
  );
}
