import { NextResponse } from "next/server";
import { SOURCE_COOKIE } from "@/features/analytics/sources";

/**
 * Enlace corto para compartir por WhatsApp: /wa lleva a la portada y /wa/propiedades/<id> a esa ficha.
 * Marca la visita como llegada desde WhatsApp con una cookie, así la URL final queda limpia.
 */
export async function GET(request: Request, ctx: RouteContext<"/wa/[[...path]]">) {
  const { path = [] } = await ctx.params;
  // Solo rutas internas simples: evita redirecciones a otros sitios.
  const safe = path.length <= 4 && path.every((segment) => /^[\w-]{1,90}$/.test(segment));
  const target = new URL(safe ? "/" + path.join("/") : "/", request.url);
  const response = NextResponse.redirect(target, 307);
  response.cookies.set(SOURCE_COOKIE, "whatsapp", { path: "/", maxAge: 6 * 60 * 60, sameSite: "lax", httpOnly: true });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
