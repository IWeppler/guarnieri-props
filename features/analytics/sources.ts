// Canales de llegada. Se guardan normalizados en gp_events.referrer para que la misma red
// cuente junta venga del parámetro utm_source o del referrer (p. ej. "instagram" e "instagram.com").

export const sourceLabels = {
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  google: "Google",
  bing: "Bing",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X (Twitter)",
  zonaprop: "Zonaprop",
  argenprop: "Argenprop",
  mercadolibre: "Mercado Libre",
} as const;

export type KnownSource = keyof typeof sourceLabels;

/** Cookie que dejan los enlaces cortos (/wa) para marcar el canal sin ensuciar la URL. */
export const SOURCE_COOKIE = "gp_src";

// Alias que puede escribir el equipo en utm_source y dominios que mandan los navegadores.
const aliases: Record<string, KnownSource> = {
  ig: "instagram", insta: "instagram",
  fb: "facebook", meta: "facebook",
  wa: "whatsapp", wsp: "whatsapp", whatsap: "whatsapp",
  twitter: "x", yt: "youtube", tt: "tiktok", ml: "mercadolibre", meli: "mercadolibre",
};

const hostRules: [RegExp, KnownSource][] = [
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, "facebook"],
  [/(^|\.)(wa\.me|whatsapp\.com)$/, "whatsapp"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"],
  [/(^|\.)zonaprop\.com\.ar$/, "zonaprop"],
  [/(^|\.)argenprop\.com$/, "argenprop"],
  [/(^|\.)mercadolibre\.com\.ar$/, "mercadolibre"],
];

/** Normaliza un utm_source escrito a mano. Devuelve "" si no sirve. */
export function sourceFromUtm(value: string | null | undefined): string {
  const clean = (value ?? "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40);
  if (!clean) return "";
  if (clean in sourceLabels) return clean;
  return aliases[clean] ?? sourceFromHost(clean) ?? clean;
}

/** Normaliza un dominio de referrer (sin www). Devuelve undefined si no es un canal conocido. */
export function sourceFromHost(host: string): KnownSource | undefined {
  return hostRules.find(([rule]) => rule.test(host))?.[1];
}

/** Navegadores internos de las apps: se identifican en el User-Agent aunque no manden referrer. */
export function sourceFromUserAgent(ua: string): KnownSource | undefined {
  if (/Instagram/.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS|\[FB/.test(ua)) return "facebook";
  if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return "tiktok";
  return undefined;
}

export function sourceLabel(source: string) {
  if (source === "" || source === "Directo") return "Directo o enlace sin origen";
  return sourceLabels[source as KnownSource] ?? source;
}
