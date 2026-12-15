import type { IconType } from "react-icons";
import { FaFacebook, FaGoogle, FaInstagram, FaTiktok, FaWhatsapp, FaXTwitter, FaYoutube } from "react-icons/fa6";
import { LuGlobe, LuHouse, LuLink, LuSearch, LuShoppingBag } from "react-icons/lu";
import type { KnownSource } from "./sources";

const icons: Record<KnownSource, IconType> = {
  instagram: FaInstagram, facebook: FaFacebook, whatsapp: FaWhatsapp, google: FaGoogle, bing: LuSearch,
  tiktok: FaTiktok, youtube: FaYoutube, x: FaXTwitter, zonaprop: LuHouse, argenprop: LuHouse, mercadolibre: LuShoppingBag,
};

export function SourceIcon({ source }: { source: string }) {
  const Icon = source === "" || source === "Directo" ? LuLink : icons[source as KnownSource] ?? LuGlobe;
  return <Icon size={15} aria-hidden="true" className="source-icon" />;
}
