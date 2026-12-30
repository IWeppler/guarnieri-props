import type { Metadata } from "next";
import { Lab } from "./_components/lab";
import { devices, variants } from "./_components/variants";
import "./hero-preview.css";

export const metadata: Metadata = { title: "Laboratorio de hero", robots: { index: false, follow: false } };

export default async function HeroPreview({ searchParams }: { searchParams: Promise<{ v?: string; vista?: string }> }) {
  const { v, vista } = await searchParams;
  return (
    <Lab initialVariant={variants.find((item) => item.id === v)?.id ?? "1"}
      initialDevice={devices.find((item) => item.id === vista)?.id ?? "desktop"} />
  );
}
