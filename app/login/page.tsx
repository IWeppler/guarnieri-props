import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/app/components/action-form";
import { BrandMark, BrandName } from "@/app/components/brand-mark";
import { signIn } from "@/lib/admin-auth";
import { getSettings } from "@/lib/site";

export const metadata: Metadata = { title: "Acceso del equipo", robots: { index: false } };

export default async function LoginPage() {
  const settings = await getSettings();
  return (
    <main className="login">
      <div className="login-card">
        <p className="brand brand-lockup"><BrandMark size={48} /> <BrandName name={settings.name} /></p>
        <h1>Panel de administración</h1>
        <ActionForm action={signIn} label="Ingresar">
          <label>Correo electrónico<input type="email" name="email" autoComplete="username" required /></label>
          <label>Contraseña<input type="password" name="password" autoComplete="current-password" required /></label>
        </ActionForm>
        <Link href="/" className="text-link">Volver al sitio</Link>
      </div>
    </main>
  );
}
