import type { NextConfig } from "next";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const config: NextConfig = {
  turbopack: { root: process.cwd() },
  // Permite abrir el entorno de desarrollo en 127.0.0.1 además de localhost.
  allowedDevOrigins: ["127.0.0.1"],
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    remotePatterns: url
      ? [new URL("/storage/v1/object/public/gp-photos/**", url)]
      : [],
  },
};

export default config;
