import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { getSettings, ogImage, siteUrl } from "@/lib/site";
import "./tailwind.css";
import "./styles.css";

const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-text", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: settings.name + " | Inmobiliaria en Marcos Paz", template: "%s | " + settings.name },
    description: settings.tagline,
    openGraph: { siteName: settings.name, locale: "es_AR", type: "website", images: [ogImage] },
  };
}

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function Layout({ children }: LayoutProps<"/">) {
  return <html lang="es-AR" className={text.variable}><body>{children}</body></html>;
}
