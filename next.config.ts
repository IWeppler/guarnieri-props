import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
];
const config: NextConfig = {
  turbopack: { root: process.cwd() },
  // Permite abrir el entorno de desarrollo en 127.0.0.1 además de localhost.
  allowedDevOrigins: ["127.0.0.1"],
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Las fotos salen de Supabase ya achicadas (lib/photo-sizes.ts): Vercel no transforma ninguna.
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
    imageSizes: [256],
    deviceSizes: [640, 1200, 1800],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
