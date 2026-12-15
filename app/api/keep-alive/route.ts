import { adminDb, demoMode } from "@/lib/supabase";

/**
 * Llamado una vez por día por el cron de Vercel (ver vercel.json).
 * Escribe y lee en la base para que Supabase no pause el proyecto gratuito por inactividad.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    return Response.json({ error: "Falta configurar CRON_SECRET" }, { status: 500 });
  }
  if (secret && request.headers.get("authorization") !== "Bearer " + secret) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  if (demoMode) return Response.json({ ok: true, demo: true });

  const { data, error } = await adminDb().rpc("gp_keep_alive");
  if (error) {
    console.error("keep-alive", error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }
  return Response.json({ ok: true, ...data }, { headers: { "cache-control": "no-store" } });
}
