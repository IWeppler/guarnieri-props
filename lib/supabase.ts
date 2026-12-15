import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { env, requireMode } from "./config";

export async function sessionClient(writeCookies = false) {
  const store = await cookies();
  return createServerClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        if (writeCookies) {
          for (const { name, value, options } of values) store.set(name, value, options);
        }
      },
    },
  });
}

export const requireStaff = cache(async (mode: "customer" | "platform", writeCookies = false) => {
  await connection();
  requireMode(mode);
  const db = await sessionClient(writeCookies);
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login");
  const table = mode === "platform" ? "lite_platform_admins" : "lite_staff";
  const { data, error } = await db.from(table).select("user_id").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error("No se pudo verificar el acceso");
  if (!data) notFound();
  return db;
});

export function customerService() {
  requireMode("customer");
  return createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// --- Guarnieri Propiedades ---------------------------------------------------

/** Sin Supabase configurado, en desarrollo el sitio muestra datos de ejemplo. */
export const demoMode = process.env.NODE_ENV !== "production" && !process.env.NEXT_PUBLIC_SUPABASE_URL;

/** Un solo reintento para lecturas públicas si se corta la conexión con Supabase. */
export async function readPublicData(url: URL, tag: "settings" | "properties", count = false) {
  const options = {
    headers: { apikey: env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), ...(count ? { Prefer: "count=exact" } : {}) },
    next: { revalidate: tag === "settings" ? 300 : 60, tags: [tag] },
  };
  try {
    const response = await fetch(url, options);
    if (![502, 503, 504].includes(response.status)) return response;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
  }
  // Una señal nueva evita reutilizar la promesa fallida durante el mismo render.
  return fetch(url, { ...options, signal: AbortSignal.timeout(6500) });
}

/** Cliente con la clave secreta. Usar solo en el servidor y después de verificar el acceso. */
export function adminDb() {
  return createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function isStaff(userId: string) {
  const { data, error } = await adminDb().from("gp_staff").select("user_id").eq("user_id", userId).maybeSingle();
  if (error) throw new Error("No se pudo verificar el acceso");
  return Boolean(data);
}

/** Verifica la sesión del panel. Redirige al login si no hay sesión válida. */
export const requireAdmin = cache(async (writeCookies = false) => {
  await connection();
  if (demoMode) return { email: "demo@guarnieri.local" };
  const db = await sessionClient(writeCookies);
  const { data: { user } } = await db.auth.getUser();
  if (!user || !(await isStaff(user.id))) redirect("/login");
  return { email: user.email ?? "" };
});
