import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/app/components/site-shell";
import { getSettings, ogImage, whatsappLink } from "@/lib/site";

const title = "Tasaciones inmobiliarias en Marcos Paz";
const description = "Pedí una tasación para vender o alquilar en Marcos Paz. Conocé qué evaluamos durante la visita y qué información conviene preparar.";
const canonical = "/tasaciones";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: { title, description, url: canonical, images: [ogImage], locale: "es_AR", type: "website" },
};

export const revalidate = 60;

export default async function AppraisalsPage() {
  const settings = await getSettings();
  const inquiry = whatsappLink(settings.whatsapp, "Hola, quiero coordinar una tasación de mi propiedad.");
  return (
    <SiteShell settings={settings}>
      <section className="wrap block">
        <div className="prose">
          <h1>{title}</h1>
          <p>Si estás pensando en vender o alquilar, visitamos tu propiedad y estimamos su valor a partir de sus características y de lo que se vende y alquila en la zona.</p>
          <h2>Qué evaluamos en la visita</h2>
          <p>Revisamos la ubicación, la superficie, la distribución, el estado de conservación y las mejoras. El entorno, los servicios y las propiedades comparables ayudan a poner esos datos en contexto.</p>
          <h2>Qué conviene tener a mano</h2>
          <p>Contanos en qué zona está, qué tipo de propiedad es y si querés venderla o alquilarla. Si tenés las medidas, un plano o fotos recientes, también sirven para preparar la visita.</p>
          <h2>Qué pasa después de la tasación</h2>
          <p>Si decidís avanzar con Guarnieri, sacamos las fotos, publicamos la propiedad y coordinamos las visitas. También te acompañamos con la documentación hasta la escritura o el contrato.</p>
          <a className="btn" href={inquiry} target="_blank" rel="noopener">Coordinar una tasación por WhatsApp</a>
          <p><Link className="text-link" href="/propiedades">Ver propiedades en venta y alquiler</Link></p>
        </div>
      </section>
    </SiteShell>
  );
}
