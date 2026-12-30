import { getCatalog, getLocations, getShowcase, previewPhotos } from "@/features/catalog/data";
import { getSitePhoto } from "@/features/contact/site-photos";
import { getSettings } from "@/lib/site";

/** Un solo juego de datos para las seis variantes: así se compara la composición y no el contenido. */
export async function getHeroData() {
  const [settings, showcase, locations, cover, { total }] = await Promise.all([
    getSettings(), getShowcase(), getLocations(), getSitePhoto("portada"), getCatalog(1, {}),
  ]);
  const featured = showcase[0];
  const featuredPhoto = featured ? previewPhotos(featured)[0] ?? null : null;
  return {
    settings, showcase, locations, total, featured, featuredPhoto,
    photo: cover ?? featuredPhoto,
    title: "Tu próximo paso, con confianza.",
    lede: "Te acompañamos en cada decisión inmobiliaria.",
    address: settings.address + ", " + settings.city,
  };
}

export type HeroData = Awaited<ReturnType<typeof getHeroData>>;
