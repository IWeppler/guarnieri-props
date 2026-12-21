import type { NextConfig } from "next";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const bucket = url ? new URL(url) : null;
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
  images: {
    // Sin "search": las fotos del sitio llevan ?v= para que se vea la última que se subió.
    remotePatterns: bucket
      ? [{
          protocol: bucket.protocol === "http:" ? "http" : "https",
          hostname: bucket.hostname,
          port: bucket.port,
          pathname: "/storage/v1/object/public/gp-photos/**",
        }]
      : [],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default config;
