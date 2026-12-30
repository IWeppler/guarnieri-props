import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScrollReveals } from "@/app/components/scroll-reveals";
import { SiteHeader } from "@/app/components/site-header";
import { HeroWindow } from "@/features/catalog/hero-window";
import { whatsappLink } from "@/lib/site";
import { getHeroData } from "../../_components/data";
import { variants } from "../../_components/variants";
import { ArchitecturalGrid } from "../../_components/variants/architectural-grid";
import { EditorialSplit } from "../../_components/variants/editorial-split";
import { FeaturedProperty } from "../../_components/variants/featured-property";
import { Immersive } from "../../_components/variants/immersive";
import { SearchFirst } from "../../_components/variants/search-first";
import { Typographic } from "../../_components/variants/typographic";
import "../../hero-preview.css";

export const revalidate = 60;

export const metadata: Metadata = { title: "Vista de hero", robots: { index: false, follow: false } };

const heroes = { "1": Immersive, "2": EditorialSplit, "3": SearchFirst, "4": ArchitecturalGrid, "5": FeaturedProperty, "6": Typographic };

export default async function HeroView({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  if (!variants.some((v) => v.id === variant)) notFound();
  const Hero = heroes[variant as keyof typeof heroes];
  const data = await getHeroData();
  const { settings, showcase, address } = data;

  // Misma navbar que el sitio, pero sin SiteShell: sus visitas de prueba no deben entrar en las métricas.
  return (
    <div className="site">
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <SiteHeader name={settings.name} phone={settings.phone} address={address} propertyPage={false}
        whatsappHref={whatsappLink(settings.whatsapp, "Hola, les escribo desde la web de " + settings.name + ".")} />
      <main id="contenido">
        <Hero {...data} />
        <div className="wrap hp-listings">
          {/* La 05 ya muestra la primera destacada arriba. */}
          <HeroWindow properties={(variant === "5" ? showcase.slice(1) : showcase).slice(0, 9)} />
        </div>
        <ScrollReveals />
      </main>
    </div>
  );
}
