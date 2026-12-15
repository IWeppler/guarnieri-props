"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormResult } from "./form-result";
import { demoMode, isStaff, sessionClient } from "./supabase";

export async function signIn(_: FormResult, form: FormData): Promise<FormResult> {
  if (demoMode) redirect("/panel");
  const values = z.object({ email: z.email().max(254), password: z.string().min(1).max(200) })
    .safeParse({ email: String(form.get("email") ?? "").trim(), password: form.get("password") });
  if (!values.success) return { error: "Revisá el correo y la contraseña." };
  const db = await sessionClient(true);
  const { data, error } = await db.auth.signInWithPassword(values.data);
  if (error || !data.user) return { error: "El correo o la contraseña no son correctos." };
  if (!(await isStaff(data.user.id))) {
    await db.auth.signOut({ scope: "local" });
    return { error: "Esta cuenta no tiene acceso al panel." };
  }
  redirect("/panel");
}

export async function signOut() {
  if (!demoMode) {
    const db = await sessionClient(true);
    await db.auth.signOut({ scope: "local" });
  }
  redirect("/login");
}
