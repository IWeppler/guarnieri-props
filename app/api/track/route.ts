import { createHash } from "node:crypto";
import { z } from "zod";
import { SOURCE_COOKIE, sourceFromHost, sourceFromUserAgent, sourceFromUtm, sourceLabels } from "@/features/analytics/sources";
import { adminDb, demoMode } from "@/lib/supabase";

const bodySchema = z.object({
  kind: z.enum(["view", "whatsapp"]),
  path: z.string().startsWith("/").max(300),
  referrer: z.string().max(1000).optional(),
  source: z.string().max(60).optional(),
  click: z.string().max(20).optional(),
});

const bots = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|lighthouse|headless|curl|wget|python|monitor/i;
const propertyPath = /^\/propiedades\/([a-z0-9-]{1,90})$/;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** La ficha va en /propiedades/<slug>; las visitas se guardan con el id de la propiedad. */
async function propertyId(path: string) {
  const key = propertyPath.exec(path)?.[1];
  if (!key) return null;
  if (uuid.test(key)) return key;
  const { data } = await adminDb().from("gp_properties").select("id").eq("slug", key).maybeSingle();
  return data?.id ?? null;
}
const noContent = () => new Response(null, { status: 204 });

/**
 * Canal de llegada, en orden de confianza: utm_source escrito a mano, enlace corto (/wa), navegador interno de la app
 * (Instagram, Facebook, TikTok), click-id que agrega la plataforma (fbclid, gclid…) y dominio del referrer.
 * "" = directo.
 */
function trafficSource(body: { source?: string; click?: string; referrer?: string }, ua: string, shortLink: string, ownHost: string | null) {
  const known = sourceFromUtm(body.source) || shortLink || sourceFromUserAgent(ua) || sourceFromUtm(body.click);
  if (known) return known;
  const referrer = body.referrer;
  if (!referrer) return "";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (host === ownHost?.replace(/^www\./, "").split(":")[0]) return "";
    return sourceFromHost(host) ?? host.slice(0, 120);
  } catch {
    return "";
  }
}

function shortLinkSource(cookie: string | null) {
  const value = new RegExp("(?:^|;\\s*)" + SOURCE_COOKIE + "=([a-z]+)").exec(cookie ?? "")?.[1] ?? "";
  return value in sourceLabels ? value : "";
}

export async function POST(request: Request) {
  if (demoMode) return noContent();
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || bots.test(ua)) return noContent();
  // Las visitas del equipo con sesión iniciada en el panel no cuentan.
  if (/sb-[^=]*-auth-token/.test(request.headers.get("cookie") ?? "")) return noContent();

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return new Response(null, { status: 400 });
  }
  const path = body.path.split(/[?#]/)[0];
  if (path.startsWith("/panel") || path.startsWith("/login") || path.startsWith("/api")) return noContent();

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "";
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  const salt = process.env.ANALYTICS_SALT ?? process.env.SUPABASE_SECRET_KEY ?? "";
  const visitor = createHash("sha256").update(day + "|" + salt + "|" + ip + "|" + ua).digest("hex").slice(0, 32);

  const { error } = await adminDb().rpc("gp_track", {
    p_kind: body.kind,
    p_path: path,
    p_property: await propertyId(path),
    p_visitor: visitor,
    p_referrer: trafficSource(body, ua, shortLinkSource(request.headers.get("cookie")), request.headers.get("host")),
    p_device: /Mobi|Android|iPhone|iPad/i.test(ua) ? "mobile" : "desktop",
  });
  if (error) console.error("track", error.message);
  return noContent();
}
