import type { Metadata } from "next";
import { SiteShell } from "@/app/components/site-shell";
import { AppraisalPlan } from "@/features/contact/appraisal-plan";
import { AppraisalRequest } from "@/features/contact/appraisal-request";
import { AppraisalSteps } from "@/features/contact/appraisal-steps";
import { getSettings, ogImage } from "@/lib/site";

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

const factors = [
  { title: "Ubicación", text: "La cuadra, el entorno y los servicios que tiene cerca." },
  { title: "Superficie", text: "Los metros del lote y los metros cubiertos." },
  { title: "Distribución", text: "Cuántos ambientes hay y cómo se conectan." },
  { title: "Estado", text: "La conservación de la construcción y sus instalaciones." },
  { title: "Mejoras", text: "Lo que se fue sumando, como una pileta, un quincho o una ampliación." },
];

export default async function AppraisalsPage() {
  const settings = await getSettings();
  return (
    <SiteShell settings={settings}>
      <section className="wrap valuation-hero">
        <div className="valuation-copy">
          <h1>{title}</h1>
          <p>Visitamos tu propiedad y estimamos su valor según sus características y lo que se vende y alquila en la zona.</p>
          <p className="valuation-call">¿Preferís hablar? Llamanos al <a href={"tel:+" + settings.whatsapp}>{settings.phone}</a> o pasá por {settings.address}.</p>
        </div>
        <AppraisalRequest whatsapp={settings.whatsapp} />
      </section>

      <section className="wrap valuation-visit" aria-labelledby="visita-titulo">
        <AppraisalPlan />
        <div>
          <h2 id="visita-titulo">Qué miramos en la visita</h2>
          <ol className="factors">
            {factors.map((factor) => (
              <li key={factor.title}><h3>{factor.title}</h3><p>{factor.text}</p></li>
            ))}
          </ol>
          <p className="valuation-tip">Si tenés un plano, las medidas o fotos recientes, dejalos a mano: ayudan a preparar la visita.</p>
        </div>
      </section>

      <section className="appraise valuation-after" aria-labelledby="despues-titulo">
        <div className="wrap">
          <h2 id="despues-titulo">De la tasación a la firma</h2>
          <AppraisalSteps />
        </div>
      </section>
    </SiteShell>
  );
}
