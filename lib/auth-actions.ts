"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMode } from "./config";
import type { FormResult } from "./form-result";
import { sessionClient } from "./supabase";

export async function login(_: FormResult, form: FormData): Promise<FormResult> {
  const mode = process.env.APP_MODE === "platform" ? "platform" : "customer";
  requireMode(mode);
  const values = z.object({ email: z.email().max(254), password: z.string().min(1).max(200) })
    .safeParse({ email: String(form.get("email") ?? "").trim(), password: form.get("password") });
  if (!values.success) return { error: "Revisá el correo y la contraseña." };
  const db = await sessionClient(true);
  const { data, error } = await db.auth.signInWithPassword(values.data);
  if (error || !data.user) return { error: "El correo o la contraseña son incorrectos." };
  const table = mode === "platform" ? "lite_platform_admins" : "lite_staff";
  const membership = await db.from(table).select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (membership.error || !membership.data) {
    await db.auth.signOut({ scope: "local" });
    return { error: "Esta cuenta no tiene acceso a este panel." };
  }
  redirect(mode === "platform" ? "/superadmin" : "/dashboard");
}

export async function logout() {
  const db = await sessionClient(true);
  await db.auth.signOut({ scope: "local" });
  redirect("/login");
}
